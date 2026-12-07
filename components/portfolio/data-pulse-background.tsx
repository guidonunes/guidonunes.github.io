"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { usePreferences } from "./preferences";

// Grid size/origin are shared with .atmosphere-grid in globals.css.
export const DATA_PULSE_CONFIG = {
  trailLength: 70,
  speed: 1,
  intensity: 0.9,
  interactionRadius: 90,
  // Coordinates are viewport fractions, snapped to grid intersections.
  // Each route has one right-angle turn; adding/removing entries changes density.
  routes: [
    { start: [0.08, 0.24], end: [0.24, 0.44], vertical: false, duration: 7.4, delay: -2.1 },
    { start: [0.88, 0.48], end: [0.76, 0.22], vertical: true, duration: 8.8, delay: -5.4 },
    { start: [0.32, 0.18], end: [0.56, 0.25], vertical: false, duration: 6.8, delay: -4.2 },
    { start: [0.12, 0.62], end: [0.32, 0.78], vertical: true, duration: 9.6, delay: -7.3 },
    { start: [0.72, 0.82], end: [0.9, 0.62], vertical: false, duration: 8.1, delay: -0.7 },
    { start: [0.62, 0.84], end: [0.4, 0.76], vertical: false, duration: 7.9, delay: -3.6 },
  ],
} as const;

export function DataPulseBackground() {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced } = usePreferences();

  useEffect(() => {
    const root = ref.current;
    if (!root || reduced) return;
    const grid = root.parentElement!;
    const groups = Array.from(root.querySelectorAll<HTMLElement>(".data-pulse-route"));
    const legs = groups.map((group) => Array.from(group.querySelectorAll<HTMLElement>(".data-pulse-leg")));
    const finePointer = matchMedia("(any-hover: hover) and (any-pointer: fine)");
    let frame = 0;
    let inView = true;
    let pointer: { x: number; y: number } | null = null;
    let routes: number[][][] = [];

    const layout = () => {
      const { width, height } = grid.getBoundingClientRect();
      const size = parseFloat(getComputedStyle(grid).getPropertyValue("--atmosphere-grid-size")) || 60;
      // CSS centers one background tile: its first line is (width - size) / 2.
      const origin = (width - size) / 2;
      const snapX = (fraction: number) => origin + Math.round((width * fraction - origin) / size) * size + 0.5;
      const snapY = (fraction: number) => Math.round(height * fraction / size) * size + 0.5;
      routes = DATA_PULSE_CONFIG.routes.map((route, index) => {
        const start = [snapX(route.start[0]), snapY(route.start[1])];
        const end = [snapX(route.end[0]), snapY(route.end[1])];
        const corner = route.vertical ? [start[0], end[1]] : [end[0], start[1]];
        let distance = 0;
        [[start, corner], [corner, end]].forEach(([from, to], legIndex) => {
          const leg = legs[index][legIndex];
          const dx = to[0] - from[0];
          const dy = to[1] - from[1];
          const length = Math.abs(dx) + Math.abs(dy);
          leg.style.left = `${from[0]}px`;
          leg.style.top = `${from[1]}px`;
          leg.style.width = `${length}px`;
          leg.style.setProperty("--leg-angle", `${Math.atan2(dy, dx)}rad`);
          leg.style.setProperty("--leg-start", `${distance}px`);
          distance += length;
        });
        groups[index].style.setProperty("--route-length", `${distance}px`);
        return [start, corner, end];
      });
    };

    const illuminate = () => {
      frame = 0;
      root.style.setProperty("--network-hover", pointer ? "1" : "0");
      if (pointer) {
        root.style.setProperty("--pointer-x", `${pointer.x}px`);
        root.style.setProperty("--pointer-y", `${pointer.y}px`);
      }
      groups.forEach((group, index) => {
        let distance = Infinity;
        if (pointer) {
          for (let i = 1; i < routes[index].length; i++) {
            const [a, b] = [routes[index][i - 1], routes[index][i]];
            const x = Math.max(Math.min(a[0], b[0]), Math.min(pointer.x, Math.max(a[0], b[0])));
            const y = Math.max(Math.min(a[1], b[1]), Math.min(pointer.y, Math.max(a[1], b[1])));
            distance = Math.min(distance, Math.hypot(pointer.x - x, pointer.y - y));
          }
        }
        group.style.setProperty("--pulse-boost", String(1 + 0.45 * Math.max(0, 1 - distance / DATA_PULSE_CONFIG.interactionRadius)));
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(illuminate); };
    const onPointer = (event: PointerEvent) => {
      if (!inView || !finePointer.matches || event.pointerType === "touch") return;
      const bounds = grid.getBoundingClientRect();
      pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      schedule();
    };
    const clear = () => { pointer = null; schedule(); };
    const updatePlayback = () => {
      const running = inView && !document.hidden;
      root.style.setProperty("--pulse-play-state", running ? "running" : "paused");
      if (!running) clear();
    };
    layout();
    updatePlayback();
    const observer = new ResizeObserver(layout);
    observer.observe(grid);
    const visibility = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updatePlayback();
    });
    visibility?.observe(grid);
    document.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", clear);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", updatePlayback);
    finePointer.addEventListener("change", clear);
    return () => {
      observer.disconnect();
      visibility?.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", clear);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", updatePlayback);
      finePointer.removeEventListener("change", clear);
      root.style.setProperty("--network-hover", "0");
      root.style.setProperty("--pulse-play-state", "paused");
    };
  }, [reduced]);

  return (
    <div ref={ref} className="data-pulse-background" aria-hidden="true" style={{
      "--pulse-intensity": DATA_PULSE_CONFIG.intensity,
      "--interaction-radius": `${DATA_PULSE_CONFIG.interactionRadius}px`,
      "--trail-length": `${DATA_PULSE_CONFIG.trailLength}px`,
    } as CSSProperties}>
      <div className="data-pulse-grid-highlight" />
      {DATA_PULSE_CONFIG.routes.map((route, index) => (
        <div key={index} className="data-pulse-route" style={{
          "--pulse-duration": `${route.duration / DATA_PULSE_CONFIG.speed}s`,
          "--pulse-delay": `${route.delay / DATA_PULSE_CONFIG.speed}s`,
        } as CSSProperties}>
          <div className="data-pulse-packet">
            <span className="data-pulse-leg"><span className="data-pulse-trail" /></span>
            <span className="data-pulse-leg"><span className="data-pulse-trail" /></span>
          </div>
        </div>
      ))}
    </div>
  );
}
