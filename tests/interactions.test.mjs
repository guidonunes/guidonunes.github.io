import { test } from "node:test";
import assert from "node:assert/strict";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { JSDOM } from "jsdom";
import { Shell } from "../components/portfolio/shell.tsx";
import { Home } from "../components/portfolio/home.tsx";
import { CaseChapters } from "../components/portfolio/case-chapters.tsx";
import { spotlight } from "../components/portfolio/logo-loop/spotlight.ts";
import { projects, siteOrigin } from "../lib/portfolio/content.ts";
import { backendTechnologies } from "../lib/portfolio/toolkit.ts";
import { createProjectStack } from "../components/portfolio/project-stack.ts";

async function mount({
  lang = "en",
  reduced = false,
  fine = false,
  mobile = false,
  content,
  observeHero = false,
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
  const frames = new Map();
  let id = 0;
  let clipboard = "";
  let contextAttempts = 0;
  let enterHero;
  const makeMedia = (matches) => ({
    matches,
    listeners: new Set(),
    addEventListener(_, fn) {
      this.listeners.add(fn);
    },
    removeEventListener(_, fn) {
      this.listeners.delete(fn);
    },
  });
  const media = makeMedia(reduced);
  const mobileHeader = makeMedia(mobile);
  win.matchMedia = (query) => query.includes("prefers-reduced-motion") ? media
    : query === "(max-width: 800px)" ? mobileHeader
    : makeMedia(query.includes("any-pointer") && fine);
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
  globalThis.IntersectionObserver = observeHero ? class {
    constructor(callback) {
      this.callback = callback;
    }
    observe(target) {
      if (target.matches(".hero-stage")) {
        enterHero = () => this.callback([{ isIntersecting: true, intersectionRatio: 1 }]);
      }
    }
    disconnect() {}
  } : undefined;
  win.HTMLCanvasElement.prototype.getContext = (type) => {
    if (type === "webgl2") contextAttempts++;
    return null;
  };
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
    mobileHeader,
    get clipboard() {
      return clipboard;
    },
    enterHero,
    get contextAttempts() {
      return contextAttempts;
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
      assert.equal(mobileHeader.listeners.size, 0, "mobile breakpoint listener must be cleaned up");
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
    const app = await mount({ lang, fine: true, mobile: true });
    assert.equal(document.querySelectorAll("main > section").length, 6);
    assert(document.querySelector("#work"));
    const stardust = document.querySelector(".hero-stardust");
    assert.equal(stardust.getAttribute("aria-hidden"), "true");
    assert(stardust.hasAttribute("data-enhanced"));
    const toggle = await app.click(".hero-motion-toggle");
    assert.equal(toggle.getAttribute("aria-label"), lang === "pt" ? "Retomar animações do fundo e dos projetos" : "Resume background and project motion");
    await app.click(toggle);
    assert.equal(toggle.getAttribute("aria-label"), lang === "pt" ? "Pausar animações do fundo e dos projetos" : "Pause background and project motion");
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
    const curtain = document.querySelector("#mobile-navigation");
    const menu = await app.click("#mobile-menu-toggle");
    assert.equal(curtain.dataset.phase, "open");
    assert(!curtain.hasAttribute("inert"));
    assert.equal(curtain.querySelector("[aria-current=location]"), null, "the hero has no active section");
    assert.equal(curtain.querySelector(".curtain-language-label").textContent, lang === "pt" ? "Idioma" : "Language");
    assert.equal(curtain.querySelector(".curtain-language [aria-current]").textContent, lang === "pt" ? "Português" : "English");
    assert(document.querySelector("main").hasAttribute("inert"));
    assert(document.documentElement.hasAttribute("data-curtain-lock"));
    assert.equal(menu.getAttribute("aria-expanded"), "true");
    await act(async () => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    assert.equal(curtain.dataset.phase, "closed");
    assert.equal(document.activeElement.id, "mobile-menu-toggle");
    await app.click("#mobile-menu-toggle");
    const contactLink = curtain.querySelector('a[href$="#contact"]');
    document.addEventListener("click", (event) => {
      assert(!document.documentElement.hasAttribute("data-curtain-lock"), "native link activation can scroll immediately");
      event.preventDefault();
    }, { once: true });
    await app.click(contactLink);
    assert.equal(curtain.dataset.phase, "closed");
    await app.click("#mobile-menu-toggle");
    contactLink.focus();
    await act(async () => {
      app.mobileHeader.matches = false;
      app.mobileHeader.listeners.forEach((fn) => fn());
    });
    assert.equal(curtain.dataset.phase, "closed");
    assert(curtain.hasAttribute("inert"));
    assert(!document.querySelector("main").hasAttribute("inert"));
    assert(!document.documentElement.hasAttribute("data-curtain-lock"));
    assert(document.activeElement.matches(".nav-rail .nav-contact"));
    await act(async () => {
      document.activeElement.blur();
      app.mobileHeader.matches = true;
      app.mobileHeader.listeners.forEach((fn) => fn());
    });
    assert.equal(document.activeElement, menu, "focus follows navigation even when the browser already blurred the hidden link");
    assert.equal(menu.getAttribute("aria-expanded"), "false");
    await act(async () => {
      app.media.matches = true;
      app.media.listeners.forEach((fn) => fn());
    });
    await app.renderFrame();
    assert(!stardust.hasAttribute("data-enhanced"));
    assert.equal(app.frames, 0, "reduced motion clears the background animation");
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

test("Spotlight resumes while the play button is hovered or has keyboard focus", async (t) => {
  const app = await mount();
  try {
    const root = document.querySelector(".toolkit-spotlight");
    const toggle = root.querySelector(".toolkit-spotlight-control");
    const setTimeout = t.mock.method(window, "setTimeout", () => 0);
    const scheduledPlayback = () => setTimeout.mock.calls.some(({ arguments: [, delay] }) => delay === spotlight.hold);

    const enter = new MouseEvent("pointerenter");
    Object.defineProperty(enter, "pointerType", { value: "mouse" });
    root.dispatchEvent(enter);
    await app.click(toggle);
    assert.equal(toggle.getAttribute("aria-label"), "Resume technology spotlight");
    setTimeout.mock.resetCalls();
    await app.click(toggle);
    assert(scheduledPlayback(), "Play resumes with the mouse inside the Spotlight");

    root.dispatchEvent(new MouseEvent("pointerleave"));
    await app.click(toggle);
    await act(async () => {
      toggle.focus();
      toggle.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    setTimeout.mock.resetCalls();
    await app.click(toggle);
    assert(scheduledPlayback(), "Play resumes with keyboard focus on the control");
  } finally {
    await app.unmount();
  }
});

test("swiping from a technology logo advances the Spotlight after pointer capture transfers", async () => {
  const app = await mount({ reduced: true });
  try {
    const rail = document.querySelector(".logoloop__list");
    const logo = rail.querySelector(".logoloop__content");
    const label = document.querySelector(".logoloop__tip");
    rail.setPointerCapture = () => {};
    const dispatchPointer = (target, type, clientX) => {
      const event = new MouseEvent(type, { bubbles: true, clientX });
      Object.assign(event, { isPrimary: true, pointerId: 1, pointerType: "touch" });
      target.dispatchEvent(event);
    };
    assert.equal(label.textContent, "Java");
    await act(async () => {
      dispatchPointer(logo, "pointerdown", 100);
      dispatchPointer(logo, "pointermove", 84);
      dispatchPointer(logo, "lostpointercapture", 68);
      dispatchPointer(rail, "pointerup", 52);
    });
    assert.equal(label.textContent, "Spring Boot");
    const segments = [...document.querySelectorAll(".toolkit-spotlight-segment")];
    assert.equal(segments.length, backendTechnologies.length);
    assert.deepEqual(segments.map((segment) => segment.hasAttribute("data-active")),
      [false, true, false, false, false, false, false]);
  } finally {
    await app.unmount();
  }
});

for (const lang of ["en", "pt"]) {
  test(`${lang}: toolkit popovers display project evidence and restore focus`, async () => {
    const app = await mount({ lang, reduced: true });
    try {
      for (const technology of backendTechnologies) {
        const trigger = document.querySelector(`.logoloop__content[aria-label="${technology.name}"]`);
        const evidence = document.getElementById(trigger.getAttribute("aria-controls"));
        await app.click(trigger);
        assert(!evidence.hidden);
        assert.equal(document.activeElement, evidence);
        assert.equal(evidence.querySelector("h4").textContent, technology.name);
        assert.equal(evidence.querySelector(".toolkit-evidence-applied").textContent, lang === "pt" ? "Aplicado em" : "Applied in");
        const description = evidence.querySelector(".toolkit-evidence-description")?.textContent;
        if (technology.description) {
          assert(description?.includes(technology.id === "docker" ? "Docker Compose" : "P1Grid"));
          assert.equal(description === technology.description, lang === "en");
        } else assert.equal(description, undefined);
        const links = [...evidence.querySelectorAll("a")];
        assert.deepEqual(links.map((link) => link.getAttribute("href")), technology.projects.map((key) => `${lang === "pt" ? "/pt" : ""}/projects/${key}/`));
        assert.deepEqual(links.map((link) => link.textContent), technology.projects.map((key) => projects[key].title));
        await act(async () => {
          links[0].focus();
          links[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        });
        assert(evidence.hidden);
        assert.equal(document.activeElement, trigger);
        await app.click(trigger);
        assert(!evidence.hidden);
        await act(async () => {
          document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
        });
        assert(evidence.hidden);
      }
    } finally {
      await app.unmount();
    }
  });
}

test("the hero uses its static fallback when WebGL2 is unavailable", async () => {
  const app = await mount({ observeHero: true });
  try {
    const stardust = document.querySelector(".hero-stardust");
    assert.equal(app.contextAttempts, 0, "the renderer waits for the hero to enter view");
    app.enterHero();
    for (let attempt = 0; attempt < 100 && !stardust.hasAttribute("data-static"); attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert(stardust.hasAttribute("data-static"));
    assert.equal(app.contextAttempts, 1);
    assert.equal(stardust.querySelector("canvas"), null);
    assert.equal(document.querySelector('.hero-actions a[href="#work"]').textContent, "View Work");
  } finally {
    await app.unmount();
  }
});

test("reduced motion skips WebGL entirely and keeps all projects available", async () => {
  const app = await mount({ reduced: true, fine: true, observeHero: true });
  try {
    const stardust = document.querySelector(".hero-stardust");
    assert(!stardust.hasAttribute("data-enhanced"));
    assert.equal(stardust.querySelector("canvas"), null);
    assert.equal(app.contextAttempts, 0);
    assert.equal(document.querySelector("#work [data-stacked], #work [data-reading]"), null);
    assert.equal(document.querySelectorAll("#work article:not([inert])").length, 4);
    assert.equal(app.frames, 0);
  } finally {
    await app.unmount();
  }
});
