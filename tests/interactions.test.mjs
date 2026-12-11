import { test } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { JSDOM } from "jsdom";
import { Shell } from "../components/portfolio/shell.tsx";
import { Home } from "../components/portfolio/home.tsx";
import { CaseChapters } from "../components/portfolio/case-chapters.tsx";
import { siteOrigin } from "../lib/portfolio/content.ts";
import { createProjectStack } from "../components/portfolio/project-stack.ts";

async function mount({
  lang = "en",
  reduced = false,
  fine = false,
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
    "Node",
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
    matches: fine,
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
  test(`${lang}: featured projects, navigation and animation cleanup`, async () => {
    const app = await mount({ lang, fine: true });
    assert.equal(document.querySelectorAll("main > section").length, 6);
    assert(document.querySelector("#work"));
    const network = document.querySelector(".hero-network");
    assert.equal(network.getAttribute("aria-hidden"), "true");
    assert(network.hasAttribute("data-playing"));
    const toggle = await app.click(".hero-motion-toggle");
    assert(!network.hasAttribute("data-playing"));
    assert.equal(toggle.getAttribute("aria-label"), lang === "pt" ? "Retomar animações do fundo e dos projetos" : "Resume background and project motion");
    await app.click(toggle);
    assert(network.hasAttribute("data-playing"));
    assert.equal(document.querySelector('.hero-actions a[href="#work"]').textContent, lang === "pt" ? "Ver Projetos" : "View Work");
    const cards = [...document.querySelectorAll("#work article")];
    assert.deepEqual(cards.map((card) => card.dataset.project), ["p1grid", "carbon", "aguia", "dca"]);
    for (const card of cards) {
      assert.equal(card.hasAttribute("inert"), false);
      assert.equal(card.querySelector(".project-case-link").getAttribute("href"),
        `${lang === "pt" ? "/pt" : ""}/projects/${card.dataset.project}/`);
      assert.equal(card.querySelectorAll(".diagram-node").length, 5);
    }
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

test("the stack reverses, exposes covered links to keyboard focus, and unpins on short screens", async () => {
  const app = await mount();
  const work = document.querySelector("#work");
  const root = work.querySelector(".project-stack");
  const deck = work.querySelector(".project-deck");
  const cards = [...deck.querySelectorAll("article")];
  const slots = [...deck.querySelectorAll(".project-slot")];
  const counter = () => work.querySelector("[data-project-count]").textContent;
  const controller = new AbortController();
  const stack = createProjectStack(work, { lang: "en", motion: true, seen: new Set(),
    schedule() {}, invalidate() {}, signal: controller.signal });
  let scroll = 0;
  window.CSS = { supports: () => true };
  root.style.setProperty("--project-edge", "10px");
  deck.style.rowGap = "90px";
  deck.getBoundingClientRect = () => ({ top: 900 - scroll });
  Object.defineProperty(deck, "offsetHeight", { value: 1840 });
  cards.forEach((card, index) => {
    Object.defineProperty(card, "offsetHeight", { value: 350 });
    Object.defineProperty(card.firstElementChild, "offsetHeight", { value: 348 });
    Object.defineProperty(slots[index], "offsetHeight", { value: 350 + (cards.length - index - 1) * 10 });
  });
  const move = (top) => { scroll = top; stack.render(scroll); };
  try {
    stack.measure(scroll, 900, 92, false);
    assert(root.hasAttribute("data-stacked"));
    move(800);
    assert.equal(counter(), "01");
    move(1236);
    assert.equal(counter(), "02");
    assert(cards[0].hasAttribute("data-covered"));
    assert.match(cards[0].style.transform, /^scale\(0\.98/);
    move(2140);
    assert.equal(counter(), "04");
    assert.equal(cards.filter((card) => card.hasAttribute("data-covered")).length, 3);
    move(800);
    assert.equal(counter(), "01");
    assert.equal(cards[0].style.transform, "");

    move(2140);
    const link = cards[0].querySelector("a");
    let revealed = false;
    link.scrollIntoView = () => { revealed = true; };
    link.matches = () => true;
    await act(async () => link.focus());
    assert(revealed);
    assert(!root.hasAttribute("data-stacked"));
    assert(cards.every((card) => !card.hasAttribute("data-covered")));
    await act(async () => document.querySelector(".hero-actions a").focus());

    stack.measure(scroll, 480, 92, true);
    assert(!root.hasAttribute("data-stacked"));
    root.style.setProperty("--project-pin-offset", "12px");
    root.style.setProperty("--project-edge", "4px");
    stack.measure(scroll, 480, 92, true);
    assert(root.hasAttribute("data-stacked"), "compact offsets allow a fully visible card to pin");

    stack.measure(scroll, 420, 92, true);
    assert(!root.hasAttribute("data-stacked"));
  } finally {
    controller.abort();
    stack.dispose();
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
  assert.equal(document.querySelector("#work [data-stacked], #work [data-reading]"), null);
  assert.equal(document.querySelectorAll("#work article:not([inert])").length, 4);
  network.parentElement.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 200 }));
  assert.equal(app.frames, 0);
  await app.unmount();
});
