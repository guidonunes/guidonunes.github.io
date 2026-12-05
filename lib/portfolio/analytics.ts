import { sendGAEvent } from "@next/third-parties/google";
import { homePath, projectKeys, projectPath, siteOrigin, type Locale, type ProjectKey } from "./content";

type Section = "header" | "hero" | "selected_work" | "about" | "technical_toolkit" | "education" | "contact" | "case_study";
type LinkLocation = "primary_action" | "social_links" | "project_preview" | "biography" | "technology_association"
  | "credential" | "language_selector" | "case_header" | "case_evidence" | "case_sources" | "case_navigation";
type LinkContext = { section: Section; link_location: LinkLocation };
type ProjectContext = { project_id: ProjectKey };
type EventParameters = {
  view_work_clicked: LinkContext;
  project_selected: ProjectContext & { section: "selected_work" };
  case_study_opened: LinkContext & ProjectContext;
  resume_clicked: LinkContext & Partial<ProjectContext> & { resume_language: Locale };
  github_clicked: LinkContext & Partial<ProjectContext>;
  linkedin_clicked: LinkContext;
  email_clicked: LinkContext & Partial<ProjectContext>;
  language_changed: LinkContext & { previous_language: Locale };
  credential_clicked: LinkContext & { credential_id: string };
  technology_project_clicked: LinkContext & ProjectContext & { technology_id: string };
};
export type AnalyticsEvent = {
  [Name in keyof EventParameters]: { name: Name; params: EventParameters[Name] & { site_language: Locale } }
}[keyof EventParameters];

export const analyticsConsentKey = "portfolio-analytics-consent-v1";
export type ConsentChoice = "accepted" | "declined";
type AnalyticsSnapshot = { gaId: string; choice: ConsentChoice | null; loadTag: boolean };

const locales = ["en", "pt"] as const;
const portfolioPaths = new Set(locales.flatMap((lang) => [homePath(lang), ...projectKeys.map((key) => projectPath(lang, key))]));
const deniedConsent = { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
const submitted = new WeakMap<Event, Set<AnalyticsEvent["name"]>>();
const listeners = new Set<() => void>();
let snapshot: AnalyticsSnapshot | null = null;
let tagPrepared = false;
let tagLoaded = false;
let documentChoice: ConsentChoice | undefined;

function portfolioUrl(value: string) {
  try {
    const { origin, pathname } = new URL(value);
    const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
    if (origin === siteOrigin && portfolioPaths.has(path)) return origin + path;
  } catch {
    // Referrers can be missing.
  }
  return "";
}

export function configuredMeasurementId() {
  if (process.env.NODE_ENV !== "production") return;
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  if (id && id !== "G-XXXXXXXXXX" && /^G-[A-Z0-9]+$/.test(id)) return id;
}

function measurementId() {
  if (typeof window !== "undefined" && portfolioUrl(window.location.href)) return configuredMeasurementId();
}

function readConsent(): ConsentChoice | null {
  if (documentChoice) return documentChoice;
  try {
    const choice = window.localStorage.getItem(analyticsConsentKey);
    if (choice === "accepted" || choice === "declined") return choice;
  } catch {
    // A browser can block local storage.
  }
  return null;
}

function removeAnalyticsCookies(id: string) {
  try {
    const names = ["_ga", `_ga_${id.slice(2)}`];
    for (const name of names) {
      if (!document.cookie.split(";").some((cookie) => cookie.trimStart().startsWith(`${name}=`))) continue;
      const expired = `${name}=; Max-Age=0; Path=/; Secure; SameSite=Lax`;
      document.cookie = expired;
      document.cookie = `${expired}; Domain=${window.location.hostname}`;
    }
  } catch {
    // Cookie access can be restricted by the browser.
  }
}

// Google reads arguments objects in its command queue.
function queueGoogleCommand(...args: [command: string, ...parameters: unknown[]]) {
  // eslint-disable-next-line prefer-rest-params -- Match the Google tag's command format.
  if (args.length) (window.dataLayer ??= []).push(arguments);
}

function prepareTag(gaId: string) {
  queueGoogleCommand("consent", "default", deniedConsent);
  queueGoogleCommand("set", {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: portfolioUrl(window.location.href),
    page_referrer: portfolioUrl(document.referrer),
    cookie_domain: window.location.hostname,
    cookie_path: "/",
    cookie_expires: 60 * 60 * 24 * 180,
    cookie_update: false,
    cookie_flags: "SameSite=Lax;Secure",
  });

  const tagUrl = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
  const onTagResult = (event: Event) => {
    const script = event.target as HTMLScriptElement | null;
    if (script?.tagName !== "SCRIPT" || script.src !== tagUrl) return;
    tagLoaded = event.type === "load";
    document.removeEventListener("load", onTagResult, true);
    document.removeEventListener("error", onTagResult, true);
  };
  document.addEventListener("load", onTagResult, true);
  document.addEventListener("error", onTagResult, true);
  tagPrepared = true;
}

function applyConsent(choice: ConsentChoice | null) {
  const gaId = measurementId();
  if (!gaId || (snapshot?.gaId === gaId && snapshot.choice === choice)) return;

  // Landings with query strings can contain data outside the site's control.
  const allowed = choice === "accepted" && !window.location.search;
  window[`ga-disable-${gaId}`] = !allowed;
  if (!allowed) removeAnalyticsCookies(gaId);

  try {
    if (allowed && !tagPrepared) prepareTag(gaId);
    if (tagPrepared) queueGoogleCommand("consent", "update", allowed
      ? { ...deniedConsent, analytics_storage: "granted" }
      : deniedConsent);
  } catch {
    // A blocked or altered Google queue must not affect the portfolio.
  }

  snapshot = { gaId, choice, loadTag: tagPrepared };
  listeners.forEach((listener) => listener());
}

function syncConsent() {
  applyConsent(readConsent());
}

function onStorage(event: StorageEvent) {
  if (event.key === analyticsConsentKey || event.key === null) {
    documentChoice = undefined;
    syncConsent();
  }
}

export function subscribeAnalytics(listener: () => void) {
  if (!measurementId()) return () => {};
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", syncConsent);
    syncConsent();
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", syncConsent);
  };
}

export const getAnalyticsSnapshot = () => snapshot;
export const getServerAnalyticsSnapshot = () => null;

export function saveAnalyticsConsent(choice: ConsentChoice) {
  if (!measurementId()) return;
  try {
    window.localStorage.setItem(analyticsConsentKey, choice);
    documentChoice = undefined;
  } catch {
    documentChoice = choice;
    if (choice === "declined") {
      try { window.localStorage.removeItem(analyticsConsentKey); } catch {}
    }
  }
  applyConsent(choice);
}

export function trackAnalytics({ name, params }: AnalyticsEvent, activation: Event) {
  const gaId = measurementId();
  if (!gaId || snapshot?.choice !== "accepted" || !tagLoaded || window.location.search || window[`ga-disable-${gaId}`] ||
      !window.dataLayer || typeof window.gtag !== "function") return;
  const sent = submitted.get(activation) ?? new Set();
  if (sent.has(name)) return;
  sent.add(name);
  submitted.set(activation, sent);

  try {
    sendGAEvent("event", name, { ...params, send_to: gaId });
  } catch {
    // Analytics failures must never block navigation.
  }
}
