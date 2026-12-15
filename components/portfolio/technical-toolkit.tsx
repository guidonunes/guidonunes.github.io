"use client";

import { useEffect, useRef } from "react";
import { translate, type Locale } from "@/lib/portfolio/content";
import { usePreferences } from "./preferences";
import { TechnologySpotlight } from "./technology-spotlight";

const fineHover = "(any-hover: hover) and (any-pointer: fine)";

const principles = [
  {
    title: "Understand before building",
    description: "Technology is a means of solving a problem, not the starting point.",
  },
  {
    title: "Make complexity manageable",
    description: "Good abstractions should make systems easier to understand, change and maintain.",
  },
  {
    title: "Understand the trade-offs",
    description: "Every technical decision comes with compromises. Good engineering is about understanding them and making deliberate choices based on context.",
  },
];

export function TechnicalToolkit({ lang, paused = false }: { lang: Locale; paused?: boolean }) {
  const panel = useRef<HTMLElement>(null);
  const { reduced } = usePreferences();
  const t = (value: string) => translate(lang, value);

  useEffect(() => {
    const node = panel.current;
    if (!node || reduced) return;

    const hover = window.matchMedia(`${fineHover} and (min-width: 641px)`);
    const listeners = new AbortController();
    const { signal } = listeners;
    let frame: number | null = null;
    let x = 0;
    let y = 0;

    const track = (event: PointerEvent) => {
      if (!hover.matches || event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      frame ??= window.requestAnimationFrame(() => {
        frame = null;
        const { left, top } = node.getBoundingClientRect();
        node.style.setProperty("--toolkit-pointer-x", `${x - left}px`);
        node.style.setProperty("--toolkit-pointer-y", `${y - top}px`);
        node.setAttribute("data-illuminated", "");
      });
    };
    const clear = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      node.removeAttribute("data-illuminated");
    };

    node.addEventListener("pointerenter", track, { signal, passive: true });
    node.addEventListener("pointermove", track, { signal, passive: true });
    node.addEventListener("pointerleave", clear, { signal });
    node.addEventListener("pointercancel", clear, { signal });
    hover.addEventListener("change", clear, { signal });
    window.addEventListener("blur", clear, { signal });
    return () => {
      listeners.abort();
      clear();
    };
  }, [reduced]);

  return (
    <section id="toolkit" className="technical-toolkit" aria-labelledby="toolkit-title" tabIndex={-1}>
      <header className="toolkit-heading">
        <p className="toolkit-eyebrow">{t("TECHNICAL TOOLKIT")}<span aria-hidden="true" /></p>
        <h2 id="toolkit-title">
          <span>{t("Tools with")}</span>{" "}<span className="toolkit-heading-accent">{t("purpose")}</span>
        </h2>
      </header>
      <TechnologySpotlight lang={lang} panelRef={panel} paused={paused} />
      <ol className="toolkit-principles" role="list">
        {principles.map(({ title, description }, index) => (
          <li key={title}>
            <span className="toolkit-principle-number" aria-hidden="true">0{index + 1}</span>
            <h3>{t(title)}</h3>
            <p>{t(description)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
