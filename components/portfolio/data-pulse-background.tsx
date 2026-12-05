"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { usePreferences } from "./preferences";

// Grid size/origin are shared with .atmosphere-grid in globals.css.
export const DATA_PULSE_CONFIG = {
  trailLength: 70,
  trailSteps: 15,
  headSize: 4.8,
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
    const groups = Array.from(root.querySelectorAll<SVGGElement>(".data-pulse-route"));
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
        const length = Math.abs(end[0] - start[0]) + Math.abs(end[1] - start[1]);
        const d = `M${start.join(",")} L${corner.join(",")} L${end.join(",")}`;
        groups[index].style.setProperty("--travel", `${length + DATA_PULSE_CONFIG.trailLength}px`);
        groups[index].querySelectorAll("path").forEach((path) => path.setAttribute("d", d));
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
    };
  }, [reduced]);

  return (
    <div ref={ref} className="data-pulse-background" aria-hidden="true" style={{
      "--pulse-intensity": DATA_PULSE_CONFIG.intensity,
      "--interaction-radius": `${DATA_PULSE_CONFIG.interactionRadius}px`,
    } as CSSProperties}>
      <div className="data-pulse-grid-highlight" />
      <svg className="data-pulse-network" width="100%" height="100%" focusable="false">
        {DATA_PULSE_CONFIG.routes.map((route, index) => (
          <g key={index} className="data-pulse-route" style={{
            "--pulse-duration": `${route.duration / DATA_PULSE_CONFIG.speed}s`,
            "--pulse-delay": `${route.delay / DATA_PULSE_CONFIG.speed}s`,
          } as CSSProperties}>
            <g className="data-pulse-packet">
              {Array.from({ length: DATA_PULSE_CONFIG.trailSteps }, (_, step) => (
                <path key={step} className="data-pulse-trail" strokeWidth={step === DATA_PULSE_CONFIG.trailSteps - 1 ? DATA_PULSE_CONFIG.headSize : 1.3}
                  style={{ "--segment-length": `${step === DATA_PULSE_CONFIG.trailSteps - 1 ? 1 : DATA_PULSE_CONFIG.trailLength * (1 - step / DATA_PULSE_CONFIG.trailSteps)}px` } as CSSProperties}
                  opacity={step === DATA_PULSE_CONFIG.trailSteps - 1 ? 0.9 : 0.12} />
              ))}
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
