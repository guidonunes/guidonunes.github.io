"use client";

import { useRef, useState, type ReactNode } from "react";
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
import { HeroObscuredContext } from "./hero-background";
import { IconDefinitions } from "./icons";
import { MobileNavigation } from "./mobile-navigation";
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
  const [heroObscured, setHeroObscured] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const position = useHomeNavigation(headerRef, !projectKey);
  const active = projectKey ? projectSection : position.active;
  const t = (value: string) => translate(lang, value);

  const other = lang === "pt" ? "en" : "pt";
  const otherHref = projectKey
    ? projectPath(other, projectKey)
    : active ? homeSectionPath(other, active) : homePath(other);
  const langSwitchLabel =
    lang === "pt"
      ? "Idioma atual: Português. Mudar para inglês"
      : "Current language: English. Switch to Portuguese";

  const languageAnalytics = { name: "language_changed", params: { site_language: other, previous_language: lang, section: "header", link_location: "language_selector" } } as const;

  const sectionLinks = homeNavigation.map(({ id, label }) => {
    const current = active === id;
    return (
      <a
        key={id}
        className={`nav-item nav-${id}`}
        href={homeSectionPath(lang, id)}
        aria-current={current ? "location" : undefined}
      >
        <span className="nav-label">
          {label[lang]}
          {reduced ? (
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
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                />
              )}
            </AnimatePresence>
          )}
        </span>
      </a>
    );
  });

  return (
    <div className={`stage ${projectKey ? "stage-case" : "stage-home"}`}>
      <IconDefinitions />
      {projectKey && (
        <div className="stage-atmosphere" aria-hidden="true">
          <div className="atmosphere-glow" />
          <div className="atmosphere-grid" />
        </div>
      )}

      <a href="#main" className="skip-link">
        {t("Skip to content")}
      </a>

      <header className="site-header" data-content={projectKey || position.scrolled ? "" : undefined} ref={headerRef}>
        <MobileNavigation
          lang={lang}
          active={active}
          header={headerRef}
          desktopNav={navRef}
          otherHref={otherHref}
          languageAnalytics={languageAnalytics}
          onObscuredChange={setHeroObscured}
        >
          <a
            className="brand"
            href={projectKey ? homePath(lang) : `${homePath(lang)}#top`}
            aria-label={t("Guilherme Nunes, home")}
          >
            <span className="brand-logo" aria-hidden="true">
              <Image src="/gn-shiplap.svg" alt="" width={32} height={26} loading="eager" unoptimized />
            </span>
            <span className="brand-name">Guilherme Nunes</span>
          </a>

          <LayoutGroup id="header-nav">
            <nav className="nav-rail" aria-label={t("Main navigation")} ref={navRef}>
              {sectionLinks}
            </nav>
          </LayoutGroup>

          <TrackedLink
            className="language-toggle"
            href={otherHref}
            analytics={languageAnalytics}
            hrefLang={other === "pt" ? "pt-BR" : "en"}
            aria-label={langSwitchLabel}
            title={langSwitchLabel}
          >
            {(["en", "pt"] as const).map((locale) => (
              <span key={locale} className="lang-opt" aria-current={lang === locale ? "true" : undefined}>
                {locale.toUpperCase()}
                {lang === locale && <span className="lang-indicator" aria-hidden="true" />}
              </span>
            ))}
          </TrackedLink>

        </MobileNavigation>
      </header>

      <HeroObscuredContext.Provider value={heroObscured}>{children}</HeroObscuredContext.Provider>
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
