import { useEffect, useRef, type RefObject } from "react";
import type { Locale, ProjectKey } from "@/lib/portfolio/content";
import { createModularAssembly } from "./modular-assembly";
import { createProjectStack } from "./project-stack";
import { addSectionHandoffs, type AddTrack, type Layout, type ScrollTrack } from "./section-handoffs";
import { usePreferences } from "./preferences";

const compactQuery = "(max-width: 820px), (max-width: 1024px) and (orientation: portrait)";
const duration = 1000;
const ease = "cubic-bezier(.33, 0, .35, 1)";

export function useHomeHandoffs(main: RefObject<HTMLElement | null>, lang: Locale, paused: boolean) {
  const { reduced } = usePreferences();
  const seenProjects = useRef(new Set<ProjectKey>());

  useEffect(() => {
    const page = main.current;
    const hero = page?.querySelector<HTMLElement>(".hero-stage");
    const work = page?.querySelector<HTMLElement>("#work");
    if (!page || !hero || !work) return;

    const compact = matchMedia(compactQuery);
    const allowMotion = !reduced && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const motion = allowMotion && typeof KeyframeEffect !== "undefined";
    const tracks: ScrollTrack[] = [];
    const toolkit = page.querySelector<HTMLElement>("#toolkit");
    const toolkitPanel = toolkit?.querySelector<HTMLElement>(".toolkit-primary");
    const controller = new AbortController();
    const { signal } = controller;
    let frame = 0;
    let compactTracks: boolean | undefined;
    let needsMeasure = true;
    let assembly: ReturnType<typeof createModularAssembly> = null;

    const addTrack: AddTrack = (target, keyframes, measure) => {
      tracks.push({ target, keyframes, measure, range: { start: 0, end: 0 } });
    };

    const render = () => {
      frame = 0;
      const scroll = window.scrollY;

      // Build effects only after the visitor moves away from the top.
      if (scroll <= 0 && compactTracks === undefined) return;
      if (compactTracks !== compact.matches) {
        compactTracks = compact.matches;
        if (motion) {
          if (!paused && toolkit && toolkitPanel) assembly ??= createModularAssembly(toolkit, toolkitPanel, schedule, signal);
          configure(compactTracks);
        }
        needsMeasure = true;
      }

      if (needsMeasure) {
        const bounds = hero.getBoundingClientRect();
        const viewport = window.innerHeight;
        const layout: Layout = {
          viewport,
          anchorOffset: Number.parseFloat(getComputedStyle(work).scrollMarginTop) || 0,
          scrollLimit: document.documentElement.scrollHeight - viewport,
          heroTop: bounds.top + scroll,
          heroHeight: Math.max(1, bounds.height),
        };
        stack?.measure(scroll, viewport, layout.anchorOffset, compactTracks);
        assembly?.measure(scroll, layout, compactTracks);
        for (const track of tracks) track.range = track.measure(layout);
        needsMeasure = false;
      }
      stack?.render(scroll);
      assembly?.render(scroll);

      for (const track of tracks) {
        const { start, end, holdFrom = start, holdUntil = end } = track.range;
        if (end <= start || scroll <= holdFrom || scroll >= holdUntil) {
          if (track.animation && track.animation.currentTime !== null) track.animation.cancel();
          continue;
        }
        const animation = track.animation ??= new Animation(new KeyframeEffect(track.target, track.keyframes, {
          duration, easing: ease, fill: "both",
        }));
        const time = duration * Math.max(0, Math.min(1, (scroll - start) / (end - start)));
        if (time !== animation.currentTime) animation.currentTime = time;
      }
    };

    const configure = (light: boolean) => {
      tracks.splice(0).forEach(({ animation }) => animation?.cancel());

      function track(target: Element | null, [start, end]: [number, number], keyframes: Keyframe[], entering = false) {
        if (!target) return;
        addTrack(target, keyframes, ({ heroTop, heroHeight, viewport }) => {
          if (entering) {
            const edge = heroTop + heroHeight - viewport;
            const distance = Math.min(viewport, 900);
            return { start: edge + start * distance, end: edge + end * distance, holdFrom: edge };
          }
          return { start: heroTop + start * heroHeight, end: heroTop + end * heroHeight, holdUntil: heroTop + 1.1 * heroHeight };
        });
      }

      // Keep the copy and its actions on one plane as the particle field recedes.
      track(hero.querySelector(".hero-inner"), [.02, light ? .6 : .54], [
        { opacity: 1, transform: "none" },
        { opacity: light ? .74 : .64, transform: light ? "translateY(-5px) scale(.991)" : "translateY(-14px) scale(.976)", offset: .38 },
        { opacity: .2, transform: light ? "translateY(-12px) scale(.98)" : "translateY(-34px) scale(.947)" },
      ]);
      track(hero.querySelector(".hero-stardust"), [.025, light ? .88 : .9], [
        { opacity: 1 },
        { opacity: .56, offset: .48 },
        { opacity: 0 },
      ]);

      if (!paused) {
        // Continue the hero's departure as the exhibition heading enters.
        track(work.querySelector(".work-eyebrow"), light ? [.043, .174] : [.062, .23], [{ opacity: .44 }, { opacity: 1 }], true);
        if (!light) {
          track(work.querySelector(".work-eyebrow > span"), [.067, .25], [
            { transform: "scaleX(.3)" }, { transform: "none" },
          ], true);
        }
        track(work.querySelector("#work-title"), light ? [.08, .272] : [.12, .4], light
          ? [{ opacity: .58, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }]
          : [
            { opacity: .32, transform: "translateY(12px)", clipPath: "inset(-.12em -.12em .65em)" },
            { opacity: 1, transform: "none", clipPath: "inset(-.12em)" },
          ], true);
      }
      const modularAssembly = assembly;
      addSectionHandoffs(page, work, light, addTrack, !paused, modularAssembly && (() => modularAssembly.start));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const measure = () => {
      needsMeasure = true;
      schedule();
    };
    const stack = createProjectStack(work, { lang, motion: allowMotion && !paused, seen: seenProjects.current, schedule, invalidate: measure, signal });
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    for (const section of page.children) observer?.observe(section);
    if (toolkitPanel) observer?.observe(toolkitPanel);
    stack?.cards.forEach((card) => observer?.observe(card));
    observer?.observe(page);
    compact.addEventListener("change", schedule, { signal });
    window.addEventListener("scroll", schedule, { passive: true, signal });
    window.addEventListener("resize", measure, { signal });
    window.addEventListener("pageshow", measure, { signal });
    document.addEventListener("visibilitychange", () => {
      stack?.visibilityChanged();
      schedule();
    }, { signal });
    if (window.scrollY > 0) {
      if (motion && window.scrollY > 12) hero.toggleAttribute("data-intro-settled", true);
      measure();
    }

    return () => {
      controller.abort();
      observer?.disconnect();
      cancelAnimationFrame(frame);
      stack?.dispose();
      assembly?.dispose();
      tracks.forEach(({ animation }) => animation?.cancel());
    };
  }, [main, lang, reduced, paused]);
}
