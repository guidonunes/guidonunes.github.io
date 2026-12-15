"use client";

import { createContext, useContext, useEffect, useRef } from "react";
import type { Locale } from "@/lib/portfolio/content";
import type { mountAntigravity } from "./antigravity/scene";
import { usePreferences } from "./preferences";

type LoadScene = typeof mountAntigravity;

export const HeroObscuredContext = createContext(false);

function checkGraphics(signal: AbortSignal): Promise<boolean> {
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") return Promise.resolve(true);
  return new Promise((resolve) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./antigravity/webgl.worker.ts", import.meta.url), { type: "module" });
    } catch {
      resolve(true);
      return;
    }

    const finish = (supported: boolean) => {
      clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      worker.terminate();
      resolve(supported);
    };
    const abort = () => finish(false);
    const timeout = setTimeout(abort, 5000);
    signal.addEventListener("abort", abort, { once: true });
    worker.onmessage = (event: MessageEvent<boolean>) => finish(event.data);
    worker.onerror = () => finish(true);
  });
}

export function HeroBackground({ lang, paused, onToggleMotion }: {
  lang: Locale;
  paused: boolean;
  onToggleMotion: () => void;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const obscured = useContext(HeroObscuredContext);
  const playback = useRef<{ paused: boolean; sync?: () => void }>({ paused: paused || obscured });
  const { reduced } = usePreferences();

  useEffect(() => {
    playback.current.paused = paused || obscured;
    playback.current.sync?.();
  }, [paused, obscured]);

  useEffect(() => {
    const layer = layerRef.current;
    const hero = layer?.parentElement;
    if (!layer || !hero) return;
    if (reduced || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hero.toggleAttribute("data-intro-settled", true);
      return;
    }

    const control = playback.current;
    const forcedColors = matchMedia("(forced-colors: active)");
    let inView = false;
    let disposed = false;
    let failed = false;
    let loading = false;
    const startup = new AbortController();
    let cancelStartup: (() => void) | undefined;
    let mountScene: LoadScene | undefined;
    let scene: ReturnType<LoadScene> | undefined;

    const canPlay = () => inView && !document.hidden && !forcedColors.matches && !control.paused;
    const fallback = () => {
      if (disposed) return;
      failed = true;
      scene?.dispose();
      scene = undefined;
      layer.setAttribute("data-static", "");
    };

    const sync = () => {
      if (disposed || failed) return;
      const active = canPlay();
      scene?.setActive(active);
      if (!active) {
        cancelStartup?.();
        cancelStartup = undefined;
        return;
      }
      if (scene || loading || cancelStartup) return;
      if (mountScene) {
        try {
          scene = mountScene(layer, hero, fallback);
          scene.setActive(true);
        } catch {
          fallback();
        }
        return;
      }

      // Give the server-rendered copy the first paint before fetching the field.
      async function load() {
        cancelStartup = undefined;
        if (disposed || !canPlay()) return;
        loading = true;
        const supported = await checkGraphics(startup.signal);
        if (disposed) return;
        if (!supported) {
          fallback();
          return;
        }
        import("./antigravity/scene").then(({ mountAntigravity }) => {
          if (disposed) return;
          loading = false;
          mountScene = mountAntigravity;
          sync();
        }, fallback);
      }

      if (typeof requestIdleCallback === "function") {
        const task = requestIdleCallback(load, { timeout: 600 });
        cancelStartup = () => cancelIdleCallback(task);
      } else {
        const task = setTimeout(load, 0);
        cancelStartup = () => clearTimeout(task);
      }
    };

    // The final portion of the scroll handoff is already near zero opacity.
    const visibleFraction = 0.1;
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= visibleFraction;
      sync();
    }, { threshold: visibleFraction });

    control.sync = sync;
    layer.setAttribute("data-enhanced", "");
    document.addEventListener("visibilitychange", sync);
    forcedColors.addEventListener("change", sync);
    observer?.observe(hero);
    if (!observer) fallback();

    return () => {
      disposed = true;
      control.sync = undefined;
      startup.abort();
      cancelStartup?.();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      forcedColors.removeEventListener("change", sync);
      scene?.dispose();
      layer.removeAttribute("data-enhanced");
      layer.removeAttribute("data-static");
    };
  }, [reduced]);

  const pauseLabel = lang === "pt" ? "Pausar animações do fundo e dos projetos" : "Pause background and project motion";
  const playLabel = lang === "pt" ? "Retomar animações do fundo e dos projetos" : "Resume background and project motion";

  return (
    <>
      <div className="hero-stardust" ref={layerRef} aria-hidden="true" />
      <button
        type="button"
        className="hero-motion-toggle"
        aria-label={paused ? playLabel : pauseLabel}
        title={paused ? playLabel : pauseLabel}
        onClick={onToggleMotion}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d={paused ? "M5.5 3.5 12 8l-6.5 4.5z" : "M6 4v8m4-8v8"} />
        </svg>
      </button>
    </>
  );
}
