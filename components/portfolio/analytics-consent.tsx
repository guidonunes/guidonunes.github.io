"use client";

import { GoogleAnalytics } from "@next/third-parties/google";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  configuredMeasurementId,
  getAnalyticsSnapshot,
  getServerAnalyticsSnapshot,
  saveAnalyticsConsent,
  subscribeAnalytics,
  type ConsentChoice,
} from "@/lib/portfolio/analytics";
import type { Locale } from "@/lib/portfolio/content";

const copy = {
  en: {
    settings: "Analytics preferences",
    heading: "Optional analytics",
    description: "With your permission, Google Analytics uses cookies to measure page visits and interactions with projects and professional links. You can change or withdraw your choice in the footer.",
    details: "How Google uses this data",
    allow: "Allow analytics",
    decline: "Decline analytics",
    accepted: "Analytics is allowed.",
    declined: "Analytics is off.",
  },
  pt: {
    settings: "Preferências de análise",
    heading: "Análise de uso opcional",
    description: "Com sua permissão, o Google Analytics usa cookies para medir visitas e interações com projetos e links profissionais. Você pode alterar sua escolha ou retirar seu consentimento no rodapé.",
    details: "Como o Google usa esses dados",
    allow: "Permitir análise",
    decline: "Recusar análise",
    accepted: "A análise de uso está permitida.",
    declined: "A análise de uso está desativada.",
  },
};

export function AnalyticsConsent({ lang }: { lang: Locale }) {
  const state = useSyncExternalStore(subscribeAnalytics, getAnalyticsSnapshot, getServerAnalyticsSnapshot);
  const [editing, setEditing] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const text = copy[lang];

  useEffect(() => {
    if (editing) panel.current?.focus({ preventScroll: true });
  }, [editing]);

  if (!configuredMeasurementId()) return null;
  const open = state !== null && (editing || state.choice === null);

  function choose(choice: ConsentChoice) {
    saveAnalyticsConsent(choice);
    setEditing(false);
    if (editing) trigger.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <button
        className="footer-analytics"
        type="button"
        ref={trigger}
        disabled={!state}
        aria-controls={state ? "analytics-preferences" : undefined}
        aria-expanded={state ? open : undefined}
        onClick={() => {
          if (editing && state?.choice === null) panel.current?.focus({ preventScroll: true });
          else setEditing(!editing);
        }}
      >
        {text.settings}
      </button>
      {state && <section
        className="analytics-preferences"
        id="analytics-preferences"
        ref={panel}
        aria-labelledby="analytics-preferences-title"
        tabIndex={-1}
        hidden={!open}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !editing || !state.choice) return;
          setEditing(false);
          trigger.current?.focus({ preventScroll: true });
        }}
      >
        <h2 id="analytics-preferences-title">{text.heading}</h2>
        <p>{text.description}</p>
        <a
          href={lang === "pt"
            ? "https://policies.google.com/technologies/partner-sites?hl=pt-BR"
            : "https://policies.google.com/technologies/partner-sites?hl=en"}
          target="_blank"
          rel="noopener noreferrer"
        >
          {text.details}
        </a>
        {state.choice && <p className="analytics-status">{text[state.choice]}</p>}
        <div className="analytics-actions">
          <button type="button" onClick={() => choose("declined")}>{text.decline}</button>
          <button type="button" onClick={() => choose("accepted")}>{text.allow}</button>
        </div>
      </section>}
      {state?.loadTag && <GoogleAnalytics gaId={state.gaId} />}
    </>
  );
}
