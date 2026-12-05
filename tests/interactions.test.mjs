import { test } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { JSDOM } from "jsdom";
import { Shell } from "../components/portfolio/shell.tsx";
import { Home } from "../components/portfolio/home.tsx";

async function mount({
  lang = "en",
  reduced = false,
  userOff = false,
  fine = false,
} = {}) {
  const dom = new JSDOM(
    '<!doctype html><html data-motion="on"><head></head><body><div id="root"></div></body></html>',
    {
      url: "https://guidonunes.github.io" + (lang === "pt" ? "/pt/" : "/"),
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
  win.matchMedia = (query) => query.includes("prefers-reduced-motion") ? media : { matches: fine, addEventListener() {}, removeEventListener() {} };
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
          { lang },
          React.createElement(Home, { lang }),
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

for (const lang of ["en", "pt"])
  test(`${lang}: project explorer homepage, controls and animation cleanup`, async () => {
    const app = await mount({ lang, fine: true });
    assert.equal(document.querySelectorAll("main > section").length, 6);
    assert(document.querySelector("#work"));
    assert.equal(document.querySelector(".data-pulse-background").getAttribute("aria-hidden"), "true");
    assert.equal(document.querySelectorAll(".data-pulse-route").length, 6);
    const before = document.querySelector(".data-pulse-trail").getAttribute("d");
    assert(before.startsWith("M"));
    assert.equal(document.querySelector(".btn-primary").getAttribute("href"), "#work");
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
    assert.equal(document.querySelector(".resume-link").getAttribute("href"), `/resume-${lang}.pdf`);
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
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 200 }));
    assert.equal(app.frames, 1, "pointer events coalesce into one frame");
    document.dispatchEvent(new MouseEvent("pointermove", { clientX: 110, clientY: 210 }));
    assert.equal(app.frames, 1);
    await act(async () => {
      app.media.matches = true;
      app.media.listeners.forEach((fn) => fn());
    });
    assert.equal(app.frames, 0, "reduced motion cancels pending interaction");
    await app.unmount();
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

test("reduced motion never initializes pulse geometry or pointer work", async () => {
  const app = await mount({ reduced: true, fine: true });
  assert.equal(document.querySelector(".data-pulse-trail").getAttribute("d"), null);
  document.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 200 }));
  assert.equal(app.frames, 0);
  await app.unmount();
});
