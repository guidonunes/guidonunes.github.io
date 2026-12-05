"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import Image from "next/image";
import {
  homePath,
  projectPath,
  translate,
  type Locale,
  type ProjectKey,
} from "@/lib/portfolio/content";
import {
  homeNavigation,
  homeSectionPath,
  projectSection,
} from "@/lib/portfolio/navigation";
import { PreferencesProvider, usePreferences } from "./preferences";
import { Icon, IconDefinitions } from "./icons";
import { DataPulseBackground } from "./data-pulse-background";
import { useHomeNavigation } from "./use-home-navigation";
import { TrackedLink } from "./tracked-link";

function ShellContent({
  children,
  lang,
  projectKey,
}: {
  children: ReactNode;
  lang: Locale;
  projectKey?: ProjectKey;
}) {
  const { reduced } = usePreferences();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const position = useHomeNavigation(headerRef, !projectKey);
  const active = projectKey ? projectSection : position.active;
  const t = (value: string) => translate(lang, value);

  useEffect(() => {
    // Match the header breakpoint so focus follows its visible navigation.
    const mobile = window.matchMedia("(max-width: 800px)");
    const onChange = () => {
      const focused = document.activeElement;
      if (mobile.matches && navRef.current?.contains(focused)) {
        menuButtonRef.current?.focus();
      } else if (!mobile.matches && (menuRef.current?.contains(focused) || focused === menuButtonRef.current)) {
        const nav = navRef.current;
        const matchingLink = Array.from(nav?.querySelectorAll("a") ?? [])
          .find((link) => link.getAttribute("href") === focused?.getAttribute("href"));
        (matchingLink ?? nav?.querySelector<HTMLAnchorElement>("a[aria-current]") ?? nav?.querySelector("a"))?.focus();
      }
      setMenuOpen(false);
    };
    mobile.addEventListener("change", onChange);
    return () => mobile.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOutside = (event: Event) => {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setMenuOpen(false);
      menuButtonRef.current?.focus({ preventScroll: true });
    };
    const controller = new AbortController();
    const { signal } = controller;
    document.addEventListener("keydown", onKeyDown, { signal });
    document.addEventListener("pointerdown", closeOutside, { signal });
    document.addEventListener("focusin", closeOutside, { signal });
    return () => controller.abort();
  }, [menuOpen]);

  const other = lang === "pt" ? "en" : "pt";
  const otherHref = projectKey
    ? projectPath(other, projectKey)
    : active ? homeSectionPath(other, active) : homePath(other);
  const langSwitchLabel =
    lang === "pt"
      ? "Idioma atual: Português. Mudar para inglês"
      : "Current language: English. Switch to Portuguese";

  const sectionLinks = (mobile = false) => homeNavigation.map(({ id, label }, index) => {
    const current = active === id;
    return (
      <a
        key={id}
        className={`nav-pill-item nav-${id}`}
        href={homeSectionPath(lang, id)}
        aria-current={current ? "location" : undefined}
        onClick={mobile ? () => setMenuOpen(false) : undefined}
      >
        {mobile ? (
          <span className="mobile-nav-index" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
        ) : reduced ? (
          current && <span className="nav-indicator" aria-hidden="true" />
        ) : (
          <AnimatePresence initial={false}>
            {current && (
              <motion.span
                className="nav-indicator"
                aria-hidden="true"
                layoutId="section-indicator"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
          </AnimatePresence>
        )}
        <span className="nav-label">{label[lang]}</span>
        {mobile && <Icon name="arrow" />}
      </a>
    );
  });

  return (
    <div className={`stage ${projectKey ? "stage-case" : "stage-home"}`}>
      <IconDefinitions />
      <div className="stage-atmosphere" aria-hidden="true">
        <div className="atmosphere-glow" />
        <div className="atmosphere-grid">
          {!projectKey && <DataPulseBackground />}
        </div>
      </div>

      <a href="#main" className="skip-link">
        {t("Skip to content")}
      </a>

      <header className="site-header" data-content={projectKey || position.content ? "" : undefined} ref={headerRef}>
        <div className="header-inner">
          <a
            className="brand"
            href={projectKey ? homePath(lang) : `${homePath(lang)}#top`}
            aria-label={t("Guilherme Nunes, home")}
            onClick={() => setMenuOpen(false)}
          >
            <span className="brand-logo" aria-hidden="true">
              <Image src="/assets/brands/logo-128.webp" alt="" width={36} height={36} loading="eager" unoptimized />
            </span>
            <span className="brand-name">Guilherme Nunes</span>
          </a>

          <LayoutGroup id="header-nav">
            <nav className="nav-pill" aria-label={t("Main navigation")} ref={navRef}>
              {sectionLinks()}
            </nav>
          </LayoutGroup>

          <TrackedLink
            className="language-toggle"
            href={otherHref}
            analytics={{ name: "language_changed", params: { site_language: other, previous_language: lang, section: "header", link_location: "language_selector" } }}
            hrefLang={other === "pt" ? "pt-BR" : "en"}
            aria-label={langSwitchLabel}
            title={langSwitchLabel}
            onClick={() => setMenuOpen(false)}
          >
            {(["en", "pt"] as const).map((locale) => (
              <span key={locale} className="lang-opt" aria-current={lang === locale ? "true" : undefined}>
                {lang === locale && <span className="lang-indicator" />}
                <span>{locale.toUpperCase()}</span>
              </span>
            ))}
          </TrackedLink>

          <button
            ref={menuButtonRef}
            id="mobile-menu-toggle"
            type="button"
            className="mobile-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? t("Close menu") : t("Open menu")}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name="menu" />
            <Icon name="close" />
          </button>
        </div>

        <div id="mobile-nav-drawer" className="mobile-drawer" hidden={!menuOpen} inert={!menuOpen} ref={menuRef}>
          <nav className="mobile-drawer-nav" aria-label={t("Main navigation")}>
            {sectionLinks(true)}
          </nav>
        </div>
      </header>

      {children}
    </div>
  );
}

export function Shell(props: {
  children: ReactNode;
  lang: Locale;
  projectKey?: ProjectKey;
}) {
  return (
    <PreferencesProvider lang={props.lang}>
      <ShellContent {...props} />
    </PreferencesProvider>
  );
}
