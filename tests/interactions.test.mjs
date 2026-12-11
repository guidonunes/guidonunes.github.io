import { test } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { JSDOM } from "jsdom";
import { Shell } from "../components/portfolio/shell.tsx";
import { Home } from "../components/portfolio/home.tsx";
import { CaseChapters } from "../components/portfolio/case-chapters.tsx";
import { siteOrigin } from "../lib/portfolio/content.ts";

async function mount({
  lang = "en",
  reduced = false,
  userOff = false,
  fine = false,
  accordion = false,
  content,
} = {}) {
  const dom = new JSDOM(
    '<!doctype html><html data-motion="on"><head></head><body><div id="root"></div></body></html>',
    {
      url: siteOrigin + (lang === "pt" ? "/pt/" : "/"),
      pretendToBeVisual: true,
    },
  );
  const win = dom.window;
  for (const key of [
    "window",
    "document",
    "navigator",
    "HTMLElement",
    "HTMLDialogElement",
    "localStorage",
    "history",
    "location",
    "AbortController",
    "Event",
    "KeyboardEvent",
    "MouseEvent",
    "StorageEvent",
  ])
    Object.defineProperty(globalThis, key, {
      value: key === "window" ? win : win[key],
      configurable: true,
      writable: true,
    });
  Object.assign(globalThis, {
    IS_REACT_ACT_ENVIRONMENT: true,
    innerHeight: 900,
    innerWidth: 1440,
    scrollY: 0,
    addEventListener: win.addEventListener.bind(win),
    removeEventListener: win.removeEventListener.bind(win),
  });
  let frames = new Map(),
    id = 0,
    clipboard = "",
    draws = 0;
  const media = {
    matches: reduced,
    listeners: new Set(),
    addEventListener(_, fn) {
      this.listeners.add(fn);
    },
    removeEventListener(_, fn) {
      this.listeners.delete(fn);
    },
  };
  win.matchMedia = (query) => query.includes("prefers-reduced-motion") ? media : {
    matches: query === "(max-width: 820px)" ? accordion : fine,
    addEventListener() {},
    removeEventListener() {},
  };
  globalThis.matchMedia = win.matchMedia;
  globalThis.getComputedStyle = win.getComputedStyle.bind(win);
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  win.HTMLElement.prototype.getBoundingClientRect = () => ({ width: 1440, height: 900, left: 0, top: 0 });
  win.requestAnimationFrame = (fn) => {
    frames.set(++id, fn);
    return id;
  };
  win.cancelAnimationFrame = (id) => frames.delete(id);
  globalThis.requestAnimationFrame = win.requestAnimationFrame;
  globalThis.cancelAnimationFrame = win.cancelAnimationFrame;
  win.scrollTo = () => {};
  win.scrollBy = () => {};
  win.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  win.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const drawing = new Proxy(
    {
      createRadialGradient() {
        return { addColorStop() {} };
      },
    },
    {
      get(target, key) {
        return (
          target[key] ||
          (() => {
            draws++;
          })
        );
      },
      set(target, key, value) {
        target[key] = value;
        return true;
      },
    },
  );
  win.HTMLCanvasElement.prototype.getContext = () => drawing;
  win.HTMLElement.prototype.animate = function () {
    let end;
    const result = {
      finished: new Promise((resolve) => {
        end = resolve;
      }),
      cancel() {
        end();
      },
      effect: { target: this },
    };
    queueMicrotask(end);
    return result;
  };
  Object.defineProperty(win.navigator, "clipboard", {
    value: {
      writeText: async (value) => {
        clipboard = value;
      },
    },
  });
  if (userOff) localStorage.setItem("portfolio-motion", "off");
  const root = createRoot(document.getElementById("root"));
  await act(async () => {
    root.render(
      React.createElement(
        React.StrictMode,
        null,
        React.createElement(
          Shell,
          { lang, projectKey: content ? "carbon" : undefined },
          content ?? React.createElement(Home, { lang }),
        ),
      ),
    );
  });
  const click = async (selector) => {
    const node =
      typeof selector === "string"
        ? document.querySelector(selector)
        : selector;
    assert(node, `missing ${selector}`);
    await act(async () =>
      node.dispatchEvent(
        new win.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }),
      ),
    );
    return node;
  };
  return {
    click,
    async renderFrame() {
      await act(async () => {
        const queued = [...frames.values()];
        frames.clear();
        for (const frame of queued) frame(performance.now());
      });
    },
    media,
    get clipboard() {
      return clipboard;
    },
    get draws() {
      return draws;
    },
    get frames() {
      return frames.size;
    },
    async unmount() {
      await act(async () => root.unmount());
      assert.equal(frames.size, 0, "animation frames must be cleaned up");
      assert.equal(
        media.listeners.size,
        0,
        "media listener must be cleaned up",
      );
      dom.window.close();
    },
  };
}

test("case chapters reconcile with the reading position after fragment navigation settles", async () => {
  const chapters = ["overview", "architecture", "delivery"].map((id) => ({ id, label: id }));
  const content = React.createElement(React.Fragment, null,
    React.createElement(CaseChapters, { chapters, label: "On this page" }),
    ...chapters.map(({ id }) => React.createElement("section", { key: id, id, style: { scrollMarginTop: "100px" } })),
  );
  const app = await mount({ content });
  try {
    Object.defineProperty(document.documentElement, "scrollHeight", { value: 2400 });
    for (const [id, top] of [["overview", -600], ["architecture", -200], ["delivery", 100]]) {
      document.getElementById(id).getBoundingClientRect = () => ({ top });
    }
    const current = () => document.querySelector(".case-chapters-desktop [aria-current]").hash;
    const fragment = async (hash) => {
      await act(async () => {
        history.replaceState(null, "", hash);
        window.dispatchEvent(new window.HashChangeEvent("hashchange"));
      });
    };

    // History can restore a reading position different from the anchor in the URL.
    await fragment("#architecture");
    assert.equal(current(), "#architecture");
    await act(async () => new Promise((resolve) => setTimeout(resolve, 180)));
    await app.renderFrame();
    assert.equal(current(), "#delivery");

    await fragment("#delivery");
    document.getElementById("architecture").getBoundingClientRect = () => ({ top: 640 });
    document.getElementById("delivery").getBoundingClientRect = () => ({ top: 1000 });
    await fragment("#top");
    await app.renderFrame();
    assert.equal(current(), "#overview");
  } finally {
    await app.unmount();
  }
});

for (const lang of ["en", "pt"])
  test(`${lang}: project explorer homepage, controls and animation cleanup`, async () => {
    const app = await mount({ lang, fine: true });
    assert.equal(document.querySelectorAll("main > section").length, 6);
    assert(document.querySelector("#work"));
    const network = document.querySelector(".hero-network");
    assert.equal(network.getAttribute("aria-hidden"), "true");
    assert(network.hasAttribute("data-playing"));
    const toggle = await app.click(".hero-motion-toggle");
    assert(!network.hasAttribute("data-playing"));
    assert.equal(toggle.getAttribute("aria-label"), lang === "pt" ? "Retomar animação do fundo" : "Resume background motion");
    await app.click(toggle);
    assert(network.hasAttribute("data-playing"));
    assert.equal(document.querySelector('.hero-actions a[href="#work"]').textContent, lang === "pt" ? "Ver Projetos" : "View Work");
    await app.click("#project-index-carbon");
    assert.equal(document.querySelector("#project-index-carbon").getAttribute("aria-expanded"), "true");
    assert.equal(document.querySelectorAll(".explorer-preview.is-selected").length, 1);
    assert.equal(document.querySelector("#project-preview-carbon a").getAttribute("href"), `${lang === "pt" ? "/pt" : ""}/projects/carbon/`);
    await act(async () => document.querySelector("#project-index-carbon").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    assert.equal(document.activeElement.id, "project-index-aguia");
    assert.equal(document.querySelector("#project-index-aguia").getAttribute("aria-expanded"), "true");
    await act(async () => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true })));
    assert.equal(document.activeElement.id, "project-index-p1grid");
    assert.equal(document.querySelector(".language-toggle").getAttribute("href"), lang === "pt" ? "/" : "/pt/");
    assert.equal(document.querySelector(".hero-actions .resume-link").getAttribute("href"), `/resume-${lang}.pdf`);
    assert.equal(document.querySelectorAll(".hero-links a").length, 3);
    const drawer = document.querySelector("#mobile-nav-drawer");
    const menu = await app.click("#mobile-menu-toggle");
    assert(!drawer.hidden);
    assert(!drawer.hasAttribute("inert"));
    assert.equal(menu.getAttribute("aria-expanded"), "true");
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    assert(drawer.hidden);
    assert.equal(document.activeElement.id, "mobile-menu-toggle");
    await app.click("#mobile-menu-toggle");
    const contactLink = drawer.querySelector(".nav-contact");
    contactLink.addEventListener("click", (event) => event.preventDefault(), { once: true });
    await app.click(contactLink);
    assert(drawer.hidden);
    await app.click("#mobile-menu-toggle");
    await act(async () => document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true })));
    assert(drawer.hidden);
    assert(drawer.hasAttribute("inert"));
    assert.equal(menu.getAttribute("aria-expanded"), "false");
    network.parentElement.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 200 }));
    assert.equal(app.frames, 1, "pointer events coalesce into one frame");
    network.parentElement.dispatchEvent(new MouseEvent("pointermove", { clientX: 110, clientY: 210 }));
    assert.equal(app.frames, 1);
    await act(async () => {
      app.media.matches = true;
      app.media.listeners.forEach((fn) => fn());
    });
    assert.equal(app.frames, 0, "reduced motion cancels pending interaction");
    await app.unmount();
  });

test("rapid project selections commit the final activation", async () => {
  const app = await mount({ lang: "pt" });
  try {
    const selectedProject = () => document.querySelector('.explorer-index[aria-expanded="true"]').id;
    const startingProject = selectedProject();
    await act(async () => {
      document.getElementById("project-index-aguia").click();
      document.getElementById("project-index-dca").click();
      document.getElementById(startingProject).click();
    });
    assert.equal(selectedProject(), startingProject);
    assert.equal(document.querySelectorAll(".explorer-preview.is-selected:not([inert])").length, 1);
    assert.equal(document.querySelector(".diagram-selection-pulse"), null);

    await app.click("#project-index-aguia");
    const outgoingPulse = document.querySelector("#project-preview-aguia .diagram-branches .diagram-selection-pulse");
    assert(outgoingPulse);
    await app.click("#project-index-dca");
    assert.equal(outgoingPulse.isConnected, false);
    assert.equal(document.querySelector(".explorer-preview[data-exiting]").id, "project-preview-aguia");
    assert(document.querySelector("#project-preview-aguia").hasAttribute("inert"));
    assert.equal(document.querySelector(".explorer-selection").closest("button").id, "project-index-dca");
    assert.equal(document.querySelectorAll(".explorer-selection").length, 1);

    const active = document.querySelector("#project-preview-dca");
    const pulses = [...active.querySelectorAll(".diagram-selection-pulse")];
    const connectors = [...active.querySelectorAll('.diagram-connector:is([data-to="1"], [data-to="2"])')];
    assert.deepEqual(pulses.map((pulse) => pulse.getAttribute("href")), connectors.map((connector) => connector.getAttribute("href")));
    await app.click("#project-index-dca");
    assert.equal(active.querySelector(".diagram-selection-pulse"), pulses[0]);
    await act(async () => pulses[1].dispatchEvent(new Event("animationend", { bubbles: true })));
    assert.equal(document.querySelector(".diagram-selection-pulse"), null);
    assert.equal(document.querySelector(".explorer-preview[data-exiting]"), null);
  } finally {
    await app.unmount();
  }
});

test("the mobile Explorer opens one inline panel and can close and reopen it", async () => {
  const app = await mount({ lang: "pt", accordion: true });
  const openPanels = () => [...document.querySelectorAll(".explorer-preview:not([inert])")].map((panel) => panel.id);
  try {
    assert.deepEqual(openPanels(), ["project-preview-p1grid"]);
    const carbon = document.getElementById("project-index-carbon");
    const carbonPanel = document.getElementById(carbon.getAttribute("aria-controls"));
    assert.equal(carbon.closest("h3").nextElementSibling, carbonPanel.parentElement);

    await app.click(carbon);
    assert.deepEqual(openPanels(), [carbonPanel.id]);
    assert.equal(document.querySelector(".diagram-selection-pulse").closest(".explorer-preview"), carbonPanel);
    await app.click(carbon);
    assert.equal(carbon.getAttribute("aria-expanded"), "false");
    assert.equal(carbonPanel.getAttribute("aria-hidden"), "true");
    assert.deepEqual(openPanels(), []);
    assert.equal(document.querySelector(".diagram-selection-pulse"), null);

    await app.click(carbon);
    assert.equal(carbon.getAttribute("aria-expanded"), "true");
    assert.deepEqual(openPanels(), [carbonPanel.id]);
    await act(async () => carbon.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    assert.deepEqual(openPanels(), ["project-preview-aguia"]);
    assert.equal(document.activeElement.id, "project-index-aguia");
  } finally {
    await app.unmount();
  }
});

test("toolkit project disclosures dismiss and restore keyboard focus", async () => {
  const app = await mount();
  const evidence = document.querySelector(".toolkit-evidence");
  const summary = evidence.querySelector("summary");
  await app.click(summary);
  assert(evidence.open);
  await act(async () => {
    const link = evidence.querySelector("a");
    link.focus();
    link.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  });
  assert(!evidence.open);
  assert.equal(document.activeElement, summary);
  await app.click(summary);
  assert(evidence.open);
  await act(async () => {
    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
  });
  assert(!evidence.open);
  await app.unmount();
});

test("reduced motion keeps the hero network static and skips pointer work", async () => {
  const app = await mount({ reduced: true, fine: true });
  const network = document.querySelector(".hero-network");
  assert(network.querySelector(".hero-network-routes path"));
  assert(!network.hasAttribute("data-interactive"));
  assert(!network.hasAttribute("data-playing"));
  await app.click("#project-index-carbon");
  assert.equal(document.querySelector(".explorer-preview.is-selected").id, "project-preview-carbon");
  assert.equal(document.querySelector(".diagram-selection-pulse, .explorer-preview[data-entering], .explorer-preview[data-exiting]"), null);
  network.parentElement.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 200 }));
  assert.equal(app.frames, 0);
  await app.unmount();
});
