"use client";

import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import {
  configuredMeasurementId,
  getAnalyticsSnapshot,
  getServerAnalyticsSnapshot,
  saveAnalyticsConsent,
  subscribeAnalytics,
  type ConsentChoice,
} from "@/lib/portfolio/analytics";
import { privacyPath, type Locale } from "@/lib/portfolio/content";

const GoogleAnalytics = lazy<ComponentType<{ gaId: string }>>(
  () => import("./google-analytics").catch(() => ({ default: () => null })),
);

const copy = {
  en: {
    settings: "Analytics preferences",
    heading: "Privacy preferences",
    description: "This page uses optional analytics cookies to understand visitor engagement. You can change your preferences at any time.",
    details: "Privacy information",
    allow: "Accept analytics",
    decline: "Decline",
  },
  pt: {
    settings: "Preferências de análise",
    heading: "Preferências de privacidade",
    description: "Esta página utiliza cookies opcionais de análise para compreender as interações dos visitantes. Você pode alterar suas preferências a qualquer momento.",
    details: "Informações de privacidade",
    allow: "Aceitar cookies de análise",
    decline: "Recusar",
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
        aria-describedby="analytics-preferences-description"
        tabIndex={-1}
        hidden={!open}
        inert={!open}
        data-editing={editing ? "" : undefined}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !editing || !state.choice) return;
          setEditing(false);
          trigger.current?.focus({ preventScroll: true });
        }}
      >
        <h2 id="analytics-preferences-title">{text.heading}</h2>
        <p id="analytics-preferences-description">{text.description}</p>
        <a
          href={privacyPath(lang)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {text.details}
        </a>
        <div className="analytics-actions">
          <button type="button" aria-pressed={state.choice === "declined"} onClick={() => choose("declined")}>{text.decline}</button>
          <button type="button" aria-pressed={state.choice === "accepted"} onClick={() => choose("accepted")}>{text.allow}</button>
        </div>
      </section>}
      {state?.loadTag && state.choice === "accepted" && (
        <Suspense fallback={null}><GoogleAnalytics gaId={state.gaId} /></Suspense>
      )}
    </>
  );
}
