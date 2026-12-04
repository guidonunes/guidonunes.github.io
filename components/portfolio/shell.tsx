"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  homePath,
  projectPath,
  translate,
  type Locale,
  type ProjectKey,
} from "@/lib/portfolio/content";
import { PreferencesProvider, usePreferences } from "./preferences";
import { Icon, IconDefinitions } from "./icons";
import { DataPulseBackground } from "./data-pulse-background";

const NAV_ITEMS = [
  { id: "work", label: "Work" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
] as const;

function ShellContent({
  children,
  lang,
  projectKey,
}: {
  children: ReactNode;
  lang: Locale;
  projectKey?: ProjectKey;
}) {
  const { dark, toggleTheme } = usePreferences();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const t = (value: string) => translate(lang, value);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const onResize = () => {
      if (window.innerWidth > 820) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  const other = lang === "pt" ? "en" : "pt";
  const otherHref = projectKey
    ? projectPath(other, projectKey)
    : homePath(other);
  const langSwitchLabel =
    lang === "pt"
      ? "Idioma atual: Português. Mudar para inglês"
      : "Current language: English. Switch to Portuguese";
  const themeLabel = dark
    ? lang === "pt"
      ? "Ativar tema claro"
      : "Switch to light theme"
    : lang === "pt"
      ? "Ativar tema escuro"
      : "Switch to dark theme";
  const themeShortLabel = dark
    ? lang === "pt"
      ? "Tema claro"
      : "Light mode"
    : lang === "pt"
      ? "Tema escuro"
      : "Dark mode";
  const soonLabel = t("Coming soon");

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

      <header className="site-header" ref={headerRef}>
        <div className="header-inner">
          <a
            className="brand"
            href={homePath(lang)}
            aria-label={t("Guilherme Nunes, home")}
          >
            <span className="brand-monogram" aria-hidden="true">
              GN
            </span>
            <span className="brand-name">Guilherme Nunes</span>
          </a>

          <nav className="nav-pill" aria-label={t("Main navigation")}>
            {NAV_ITEMS.map(({ id, label }) => id !== "contact" ? (
              <a key={id} className={`nav-pill-item nav-${id}`} href={`${homePath(lang)}#${id}`} onClick={() => setMenuOpen(false)}>{t(label)}</a>
            ) : (
              <span
                key={id}
                className="nav-pill-item"
                aria-disabled="true"
                title={soonLabel}
              >
                {t(label)}
              </span>
            ))}
          </nav>

          <div className="header-controls">
            <a
              className="language-toggle"
              href={otherHref}
              lang={other === "pt" ? "pt-BR" : "en"}
              aria-label={langSwitchLabel}
              title={langSwitchLabel}
            >
              <span
                className={`lang-opt${lang === "en" ? " active" : ""}`}
                aria-current={lang === "en" ? "true" : undefined}
              >
                EN
              </span>
              <span
                className={`lang-opt${lang === "pt" ? " active" : ""}`}
                aria-current={lang === "pt" ? "true" : undefined}
              >
                PT
              </span>
            </a>

            <button
              id="theme-toggle"
              type="button"
              className="theme-toggle"
              aria-label={themeLabel}
              title={themeLabel}
              aria-pressed={!dark}
              onClick={toggleTheme}
            >
              <Icon name={dark ? "sun" : "theme"} />
            </button>
          </div>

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
            <Icon name={menuOpen ? "close" : "menu"} />
          </button>
        </div>

        <div className="mobile-drawer-wrap">
          <div
            id="mobile-nav-drawer"
            className="mobile-drawer"
            hidden={!menuOpen}
          >
            <nav
              className="mobile-drawer-nav"
              aria-label={t("Main navigation")}
            >
              {NAV_ITEMS.map(({ id, label }) => id !== "contact" ? (
                <a key={id} className={`nav-pill-item nav-${id}`} href={`${homePath(lang)}#${id}`} onClick={() => setMenuOpen(false)}>{t(label)}</a>
              ) : (
                <span
                  key={id}
                  className="nav-pill-item"
                  aria-disabled="true"
                  title={soonLabel}
                >
                  <span>{t(label)}</span>
                  <span className="mobile-soon-tag">{soonLabel}</span>
                </span>
              ))}
            </nav>

            <div className="mobile-drawer-controls">
              <a
                className="language-toggle"
                href={otherHref}
                lang={other === "pt" ? "pt-BR" : "en"}
                aria-label={langSwitchLabel}
                onClick={() => setMenuOpen(false)}
              >
                <span
                  className={`lang-opt${lang === "en" ? " active" : ""}`}
                  aria-current={lang === "en" ? "true" : undefined}
                >
                  EN
                </span>
                <span
                  className={`lang-opt${lang === "pt" ? " active" : ""}`}
                  aria-current={lang === "pt" ? "true" : undefined}
                >
                  PT
                </span>
              </a>

              <button
                type="button"
                className="theme-toggle mobile-theme-btn"
                aria-label={themeLabel}
                aria-pressed={!dark}
                onClick={toggleTheme}
              >
                <Icon name={dark ? "sun" : "theme"} />
                <span>{themeShortLabel}</span>
              </button>
            </div>
          </div>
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
