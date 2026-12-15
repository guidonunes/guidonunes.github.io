"use client";

import {
  Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState,
  type CSSProperties, type MouseEvent, type ReactNode, type RefObject,
} from "react";
import type { AnalyticsEvent } from "@/lib/portfolio/analytics";
import { translate, type Locale } from "@/lib/portfolio/content";
import { homeNavigation, homeSectionPath, type HomeSection } from "@/lib/portfolio/navigation";
import { usePreferences } from "./preferences";
import { TrackedLink } from "./tracked-link";

// Keep in sync with the mobile header media queries.
const mobileHeaderQuery = "(max-width: 800px)";
const languages = { en: "English", pt: "Português" };
const languageTags = { en: "en", pt: "pt-BR" };

type Phase = "closed" | "opening" | "open" | "closing";

function lockPage(header: HTMLElement, scroller: HTMLElement) {
  const root = document.documentElement;
  // Freeze even if a native smooth fragment scroll is still in flight.
  window.scrollTo({ left: window.scrollX, top: window.scrollY, behavior: "instant" });
  root.setAttribute("data-curtain-lock", "");

  // Isolate the page, including the footer outside the portfolio shell.
  const isolated: Element[] = [];
  for (let branch = header; branch.parentElement && branch !== document.body; branch = branch.parentElement) {
    for (const sibling of branch.parentElement.children) {
      if (sibling === branch || sibling.hasAttribute("inert") || sibling.matches("script, style, link")) continue;
      sibling.setAttribute("inert", "");
      isolated.push(sibling);
    }
  }

  // Some mobile WebViews still let a touch gesture chain to an overflow-locked root.
  const controller = new AbortController();
  const { signal } = controller;
  let lastY = 0;
  document.addEventListener("touchstart", (event) => {
    lastY = event.touches[0]?.clientY ?? 0;
  }, { passive: true, signal });
  document.addEventListener("touchmove", (event) => {
    if (event.touches.length !== 1) return;
    const y = event.touches[0].clientY;
    const delta = y - lastY;
    lastY = y;
    const remaining = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
    const canScroll = scroller.contains(event.target as Node) &&
      (delta > 0 ? scroller.scrollTop > 0 : remaining > 1);
    if (!canScroll && event.cancelable) event.preventDefault();
  }, { passive: false, signal });

  return () => {
    controller.abort();
    root.removeAttribute("data-curtain-lock");
    isolated.forEach((node) => node.removeAttribute("inert"));
  };
}

export function MobileNavigation({
  children, lang, active, otherHref, languageAnalytics, header, desktopNav, onObscuredChange,
}: {
  children: ReactNode;
  lang: Locale;
  active?: HomeSection | null;
  otherHref: string;
  languageAnalytics: AnalyticsEvent;
  header: RefObject<HTMLElement | null>;
  desktopNav: RefObject<HTMLElement | null>;
  onObscuredChange: (obscured: boolean) => void;
}) {
  const { reduced } = usePreferences();
  const [phase, setPhase] = useState<Phase>("closed");
  const expanded = phase === "opening" || phase === "open";
  const toggle = useRef<HTMLButtonElement>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const release = useRef<(() => void) | null>(null);
  const t = (value: string) => translate(lang, value);

  const unlock = useCallback(() => {
    release.current?.();
    release.current = null;
  }, []);

  const close = useCallback((followLink = false) => {
    if (curtain.current?.contains(document.activeElement)) {
      toggle.current?.focus({ preventScroll: true });
    }
    // Unlock before the browser performs a native fragment jump or document navigation.
    if (followLink) unlock();
    onObscuredChange(false);
    setPhase("closing");
  }, [onObscuredChange, unlock]);

  function activate() {
    if (expanded) {
      close();
      return;
    }
    if (!header.current || !scroller.current || !matchMedia(mobileHeaderQuery).matches) return;
    toggle.current?.focus({ preventScroll: true });
    release.current ??= lockPage(header.current, scroller.current);
    setPhase("opening");
  }

  function followLink(event: MouseEvent<HTMLElement>) {
    if (expanded && event.button === 0 &&
        !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) close(true);
  }

  useLayoutEffect(() => {
    if (phase !== "opening" && phase !== "closing") return;
    let current = true;
    // CSS transitions reverse from their interpolated position. Await only the
    // sweep for coverage/cleanup, and ignore completions from an interrupted run.
    const sweep = reduced ? undefined : surface.current?.getAnimations?.().find((animation) =>
      "transitionProperty" in animation && String(animation.transitionProperty).endsWith("clip-path"),
    );
    const settle = () => {
      if (!current) return;
      if (phase === "opening") {
        onObscuredChange(true);
        setPhase("open");
      } else {
        unlock();
        if (scroller.current) scroller.current.scrollTop = 0;
        setPhase("closed");
      }
    };
    void (sweep?.finished ?? Promise.resolve()).then(settle, settle);
    return () => { current = false; };
  }, [onObscuredChange, phase, reduced, unlock]);

  useEffect(() => {
    const bar = header.current;
    const panel = curtain.current;
    if (!bar || !panel) return;
    const mobile = matchMedia(mobileHeaderQuery);
    let headerFocus: HTMLElement | null = null;
    const rememberFocus = (event: FocusEvent) => {
      headerFocus = event.target instanceof HTMLElement && bar.contains(event.target) ? event.target : null;
    };
    const measure = () => {
      if (bar.offsetHeight) panel.style.setProperty("--curtain-header-height", bar.offsetHeight + "px");
    };
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    observer?.observe(bar);
    measure();

    const reset = () => {
      unlock();
      onObscuredChange(false);
      if (scroller.current) scroller.current.scrollTop = 0;
      setPhase("closed");
    };
    const onBreakpoint = () => {
      // The browser may blur a link as soon as the old navigation is hidden.
      const focused = document.activeElement === document.body ? headerFocus : document.activeElement;
      const nav = desktopNav.current;
      const desktopLanguage = bar.querySelector<HTMLAnchorElement>(".language-toggle");
      if (mobile.matches && (nav?.contains(focused) || focused === desktopLanguage)) {
        toggle.current?.focus({ preventScroll: true });
      } else if (!mobile.matches && (panel.contains(focused) || focused === toggle.current)) {
        const href = focused?.getAttribute("href");
        const matching = [...(nav?.querySelectorAll("a") ?? [])].find((link) => link.getAttribute("href") === href);
        const next = href && desktopLanguage?.getAttribute("href") === href ? desktopLanguage
          : matching ?? nav?.querySelector<HTMLAnchorElement>("a[aria-current]") ?? nav?.querySelector("a");
        next?.focus({ preventScroll: true });
      }
      measure();
      reset();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset();
    };
    mobile.addEventListener("change", onBreakpoint);
    document.addEventListener("focusin", rememberFocus);
    window.addEventListener("pagehide", reset);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      observer?.disconnect();
      mobile.removeEventListener("change", onBreakpoint);
      document.removeEventListener("focusin", rememberFocus);
      window.removeEventListener("pagehide", reset);
      window.removeEventListener("pageshow", onPageShow);
      unlock();
    };
  }, [desktopNav, header, onObscuredChange, unlock]);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        toggle.current?.focus({ preventScroll: true });
        close();
      } else if (event.key === "Tab") {
        const first = header.current?.querySelector<HTMLAnchorElement>(".brand");
        const last = curtain.current?.querySelector<HTMLAnchorElement>(".curtain-language-link");
        if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close, expanded, header]);

  return (
    <>
      <div className="header-inner" onClick={(event) => {
        if ((event.target as Element).closest(".brand")) followLink(event);
      }}>
        {children}
        <button
          ref={toggle}
          type="button"
          id="mobile-menu-toggle"
          className="curtain-toggle"
          aria-expanded={expanded}
          aria-controls="mobile-navigation"
          aria-label={t(expanded ? "Close menu" : "Open menu")}
          onClick={activate}
        >
          <span className="curtain-toggle-icon" aria-hidden="true"><i /><i /><i /></span>
        </button>
      </div>

      <div id="mobile-navigation" className="curtain" data-phase={phase} ref={curtain}
        aria-hidden={!expanded} inert={!expanded}>
        <div className="curtain-surface" ref={surface}>
          <div className="curtain-scroll" ref={scroller}>
            <div className="curtain-content">
              <nav aria-label={t("Main navigation")}>
                <ul className="curtain-links">
                  {homeNavigation.map(({ id, label }, index) => (
                    <li key={id} style={{ "--curtain-row": index } as CSSProperties}>
                      <a className="curtain-link" href={homeSectionPath(lang, id)}
                        aria-current={active === id ? "location" : undefined} onClick={followLink}>
                        <span className="curtain-row-mask">
                          <span className="curtain-row">
                            <span className="curtain-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                            <span className="curtain-label">{label[lang]}</span>
                          </span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="curtain-lower">
                <div className="curtain-language" role="group" aria-labelledby="curtain-language-label">
                  <p className="curtain-language-label" id="curtain-language-label">{t("Language")}</p>
                  <div className="curtain-language-options">
                    {(["en", "pt"] as const).map((locale) => (
                      <Fragment key={locale}>
                        {locale === "pt" && <span className="curtain-language-separator" aria-hidden="true">—</span>}
                        {locale === lang ? (
                          <span lang={languageTags[locale]} aria-current="true">{languages[locale]}</span>
                        ) : (
                          <TrackedLink className="curtain-language-link" lang={languageTags[locale]}
                            hrefLang={languageTags[locale]} href={otherHref} analytics={languageAnalytics} onClick={followLink}>
                            {languages[locale]}
                          </TrackedLink>
                        )}
                      </Fragment>
                    ))}
                  </div>
                </div>
                <p className="curtain-signature">GUIDONUNES.COM</p>
              </div>
            </div>
          </div>
          <div className="curtain-edge" aria-hidden="true" />
        </div>
      </div>
    </>
  );
}
