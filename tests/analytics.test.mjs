import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { JSDOM, VirtualConsole } from "jsdom";

// Load the provider and its consumers through the same tsx module cache.
const require = createRequire(import.meta.url);
const { AnalyticsConsent } = require("../components/portfolio/analytics-consent.tsx");
const { PreferencesProvider } = require("../components/portfolio/preferences.tsx");
const { TechnicalToolkit } = require("../components/portfolio/technical-toolkit.tsx");
const { TrackedLink } = require("../components/portfolio/tracked-link.tsx");
const { analyticsConsentKey, getAnalyticsSnapshot, subscribeAnalytics, trackAnalytics } =
  require("../lib/portfolio/analytics.ts");
const { createProjectStack } = require("../components/portfolio/project-stack.ts");

const site = "https://guidonunes.com";
const gaId = "G-TEST000001";
const tagSrc = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
const resumeEvent = {
  name: "resume_clicked",
  params: { site_language: "pt", resume_language: "pt", section: "hero", link_location: "primary_action" },
};

function installBrowser(dom) {
  const win = dom.window;
  win.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
  const globals = {
    window: win,
    document: win.document,
    AbortController: win.AbortController,
    matchMedia: win.matchMedia,
    getComputedStyle: win.getComputedStyle.bind(win),
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  const previousGlobals = Object.keys(globals).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  const previousEnv = ["NODE_ENV", "NEXT_PUBLIC_GA_MEASUREMENT_ID"].map((name) => [name, process.env[name]]);
  Object.assign(globalThis, globals);
  return () => {
    dom.window.close();
    for (const [name, descriptor] of previousGlobals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
    for (const [name, value] of previousEnv) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  };
}

test("the analytics gate requires the configured HTTPS production origin and an eligible route", (context) => {
  const dom = new JSDOM("", { url: site });
  context.after(installBrowser(dom));

  dom.window.localStorage.setItem(analyticsConsentKey, "accepted");
  for (const [environment, id, url] of [
    ["production", "", site],
    ["production", "UA-12345678", site],
    ["production", "G-XXXXXXXXXX", site],
    ["development", gaId, site],
    ["test", gaId, site],
    ["production", gaId, "http://localhost:4173"],
    ["production", gaId, "https://guidonunes.github.io/"],
    ["production", gaId, "https://guidonunes.github.io/pt/"],
    ["production", gaId, "http://guidonunes.com/"],
    ["production", gaId, "https://www.guidonunes.com/"],
    ["production", gaId, `${site}/404.html`],
    ["production", gaId, `${site}/privacy/`],
    ["production", gaId, `${site}/pt/privacy/`],
  ]) {
    process.env.NODE_ENV = environment;
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = id;
    dom.reconfigure({ url });
    const notify = context.mock.fn();
    const unsubscribe = subscribeAnalytics(notify);
    trackAnalytics(resumeEvent, new dom.window.Event("click"));
    assert.equal(notify.mock.callCount(), 0);
    assert.equal(dom.window.dataLayer, undefined);
    unsubscribe();
  }
});

test("localized opt-in, single tag, typed events, storage sync, and withdrawal", async (context) => {
  const browserErrors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (error) => browserErrors.push(error.message));
  const dom = new JSDOM('<div id="root"></div>', {
    url: `${site}/`,
    referrer: `${site}/projects/carbon/?secret=private#about`,
    pretendToBeVisual: true,
    runScripts: "dangerously",
    virtualConsole,
  });
  const win = dom.window;
  const cleanup = installBrowser(dom);
  process.env.NODE_ENV = "production";
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = gaId;

  const root = createRoot(document.getElementById("root"));
  context.after(async () => {
    await act(async () => root.unmount());
    cleanup();
  });
  let activations = 0;
  const render = (lang) => act(async () => root.render(React.createElement(
    React.StrictMode,
    null,
    React.createElement(AnalyticsConsent, { lang }),
    React.createElement(PreferencesProvider, { lang: "pt" }, React.createElement(TechnicalToolkit, { lang: "pt" })),
    React.createElement(TrackedLink, {
      id: "resume",
      href: "#resume",
      analytics: resumeEvent,
      onClick() { activations++; },
    }, "Résumé"),
  )));
  const click = (selector, type = "click", button = 0) => act(async () => {
    const target = document.querySelector(selector);
    const link = target instanceof win.HTMLAnchorElement;
    if (link) {
      // Let React track the click before blocking navigation in JSDOM.
      document.addEventListener(type, (event) => event.preventDefault(), { once: true });
    }
    const activation = new win.MouseEvent(type, { button, bubbles: true, cancelable: true });
    target.dispatchEvent(activation);
    if (link) assert.equal(activation.defaultPrevented, true);
  });
  const panel = () => document.querySelector(".analytics-preferences");
  const buttons = (child) => `.analytics-actions button:${child}-child`;
  const panelCopy = () => [...panel().querySelectorAll("h2, p, button")].map((node) => node.textContent);
  const queue = (kind) => (win.dataLayer ?? []).map((command) => Array.from(command)).filter(([name]) => name === kind);
  const tag = () => document.querySelector(`script[src="${tagSrc}"]`);
  const disableFlag = `ga-disable-${gaId}`;
  const assertAwaitingConsent = (label) => {
    const preferences = document.querySelector(".footer-analytics");
    assert.equal(preferences.textContent, label);
    assert.equal(preferences.disabled, false);
    assert.equal(preferences.getAttribute("aria-expanded"), "true");
    assert.equal(panel().hidden, false);
    assert.equal(win.localStorage.getItem(analyticsConsentKey), null);
    assert.equal(win[disableFlag], true);
    trackAnalytics(resumeEvent, new win.Event("click"));
    assert.equal(win.dataLayer, undefined);
    assert.equal(tag(), null);
    assert.equal(document.cookie, "");
  };

  await render("en");
  assertAwaitingConsent("Analytics preferences");
  assert.equal(panel().querySelector("a").getAttribute("href"), "/privacy/");

  dom.reconfigure({ url: `${site}/pt/#work` });
  await render("pt");
  assertAwaitingConsent("Preferências de análise");
  assert.deepEqual(panelCopy(), [
    "Preferências de privacidade",
    "Esta página utiliza cookies opcionais de análise para compreender as interações dos visitantes. Você pode alterar suas preferências a qualquer momento.",
    "Recusar",
    "Aceitar cookies de análise",
  ]);
  assert.equal(panel().querySelector("a").getAttribute("href"), "/pt/privacy/");
  dom.reconfigure({ url: `${site}/pt/?email=private#work` });
  await click(buttons("last"));
  assert.equal(win.localStorage.getItem(analyticsConsentKey), "accepted");
  assert.equal(tag(), null, "query-bearing landings stay untracked");
  assert.equal(win[disableFlag], true);

  await click(".footer-analytics");
  await click(buttons("first"));
  assert.equal(win.localStorage.getItem(analyticsConsentKey), "declined");
  assert.equal(win.dataLayer, undefined);
  assert.equal(panel().hidden, true);
  assert.equal(panel().hasAttribute("inert"), true);

  dom.reconfigure({ url: `${site}/#work` });
  await render("en");
  await click(".footer-analytics");
  assert.deepEqual(panelCopy(), [
    "Privacy preferences",
    "This page uses optional analytics cookies to understand visitor engagement. You can change your preferences at any time.",
    "Decline",
    "Accept analytics",
  ]);
  assert.equal(panel().querySelector("a").getAttribute("href"), "/privacy/");
  assert.equal(panel().hasAttribute("inert"), false);
  assert.equal(document.querySelector(buttons("first")).getAttribute("aria-pressed"), "true");
  assert.equal(document.activeElement, panel());
  await click(buttons("last"));
  assert.equal(document.activeElement, document.querySelector(".footer-analytics"));
  assert.equal(win[disableFlag], false);
  await act(async () => { await import("../components/portfolio/google-analytics.tsx"); });
  assert.equal(document.querySelectorAll(`script[src="${tagSrc}"]`).length, 1);
  assert.equal(queue("config").length, 1);
  assert.equal(queue("consent")[0][2].analytics_storage, "denied");
  assert.equal(queue("consent")[1][2].analytics_storage, "granted");
  assert.equal(queue("consent")[1][2].ad_user_data, "denied");
  const [[, config]] = queue("set");
  assert.equal(config.page_location, `${site}/`);
  assert.equal(config.page_referrer, `${site}/projects/carbon/`);
  assert.equal(config.cookie_domain, "guidonunes.com");
  assert.equal(config.allow_google_signals, false);
  assert.equal(config.allow_ad_personalization_signals, false);

  await click("#resume");
  assert.equal(activations, 1);
  assert.equal(queue("event").length, 0, "the remote tag is not ready");
  tag().dispatchEvent(new win.Event("load"));
  await click("#resume");
  await click("#resume", "auxclick", 1);
  assert.deepEqual(queue("event"), [
    ["event", "resume_clicked", { ...resumeEvent.params, send_to: gaId }],
    ["event", "resume_clicked", { ...resumeEvent.params, send_to: gaId }],
  ]);

  const activation = new win.Event("click");
  assert.equal(getAnalyticsSnapshot()?.choice, "accepted");
  assert.equal(win.location.search, "");
  trackAnalytics(resumeEvent, activation);
  trackAnalytics(resumeEvent, activation);
  assert.equal(queue("event").length, 3, "one event per name and activation");
  await click('.logoloop__content[aria-label="Spring Boot"]');
  await click('.toolkit-evidence-panel:not([hidden]) a[href="/pt/projects/aguia/"]');
  const toolkitContext = { project_id: "aguia", site_language: "pt", section: "technical_toolkit", link_location: "technology_association", send_to: gaId };
  assert.deepEqual(queue("event").slice(3), [
    ["event", "case_study_opened", toolkitContext],
    ["event", "technology_project_clicked", { ...toolkitContext, technology_id: "spring_boot" }],
  ]);
  assert.equal(queue("event").some(([, name]) => name === "page_view"), false);

  await click(".footer-analytics");
  const savedPush = win.dataLayer.push;
  win.dataLayer.push = () => { throw new Error("blocked analytics"); };
  await click("#resume");
  assert.equal(activations, 3, "a failing GA queue leaves the link handler intact");
  win.dataLayer.push = savedPush;

  document.cookie = "_ga=test; Path=/; Secure";
  document.cookie = `_ga_${gaId.slice(2)}=test; Path=/; Secure`;
  document.cookie = "other=keep; Path=/; Secure";
  await click(buttons("first"));
  assert.equal(win[disableFlag], true);
  assert.equal(document.cookie, "other=keep");
  assert.equal(win.localStorage.getItem(analyticsConsentKey), "declined");
  await click("#resume");
  assert.equal(queue("event").length, 5);

  await act(async () => {
    win.localStorage.setItem(analyticsConsentKey, "accepted");
    win.dispatchEvent(new win.StorageEvent("storage", { key: analyticsConsentKey }));
  });
  assert.equal(win[disableFlag], false);
  assert.equal(document.querySelectorAll(`script[src="${tagSrc}"]`).length, 1);
  assert.equal(queue("config").length, 1, "re-acceptance does not initialize a second tag");

  const work = document.createElement("section");
  work.innerHTML = `<div class="project-stack"><span data-project-count></span><span class="project-progress-fill"></span>
    <div class="project-deck" style="row-gap:60px">${["p1grid", "carbon"].map((key) =>
      `<div class="project-slot"><article class="project-card" data-project="${key}"><div class="project-card-body"></div></article></div>`
    ).join("")}</div></div>`;
  document.body.append(work);
  const deck = work.querySelector(".project-deck");
  deck.getBoundingClientRect = () => ({ top: 100 });
  Object.defineProperty(deck, "offsetHeight", { value: 760 });
  work.querySelectorAll(".project-card, .project-slot").forEach((node) => Object.defineProperty(node, "offsetHeight", { value: 350 }));
  const timers = new Map();
  let id = 0;
  const setTimeout = win.setTimeout;
  const clearTimeout = win.clearTimeout;
  win.setTimeout = (callback, delay) => {
    assert.equal(delay, 750);
    timers.set(++id, callback);
    return id;
  };
  win.clearTimeout = (key) => timers.delete(key);
  const settle = () => {
    const pending = [...timers.values()];
    timers.clear();
    pending.forEach((callback) => callback());
  };
  const controller = new win.AbortController();
  const stack = createProjectStack(work, {
    lang: "pt", motion: false, seen: new Set(), schedule() {}, invalidate() {}, signal: controller.signal,
  });
  try {
    stack.measure(0, 420, 92, true);
    stack.render(0);
    stack.render(410);
    settle();
    stack.render(0);
    settle();
    stack.render(410);
    settle();
    const exposures = () => queue("event").filter(([, name]) => name === "project_exposed").map(([, , params]) => params);
    assert.deepEqual(exposures(), [
      { project_id: "carbon", site_language: "pt", section: "selected_work", send_to: gaId },
      { project_id: "p1grid", site_language: "pt", section: "selected_work", send_to: gaId },
    ], "rapid and reverse scroll should only emit sustained exposures once");
  } finally {
    stack.dispose();
    controller.abort();
    win.setTimeout = setTimeout;
    win.clearTimeout = clearTimeout;
    work.remove();
  }

  await act(async () => {
    win.localStorage.setItem(analyticsConsentKey, "declined");
    win.dispatchEvent(new win.StorageEvent("storage", { key: analyticsConsentKey }));
  });
  assert.equal(win[disableFlag], true);
  assert.deepEqual(browserErrors, []);
});
