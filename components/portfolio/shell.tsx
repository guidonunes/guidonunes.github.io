"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  homePath,
  projectPath,
  translate,
  type Locale,
  type ProjectKey,
} from "@/lib/portfolio/content";
import { installPageMotion } from "@/lib/portfolio/page-motion";
import { PreferencesProvider, usePreferences } from "./preferences";
import { Footer } from "./footer";
import { Icon, IconDefinitions } from "./icons";

const NAV_ITEMS = [
  { id: "home", label: "Home" },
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
  const { reduced, deviceReduced, toggleMotion } = usePreferences();
  const [active, setActive] = useState(projectKey ? "work" : "home");
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const t = (value: string) => translate(lang, value);

  useEffect(() => installPageMotion(reduced), [reduced]);

  useEffect(() => {
    if (projectKey) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const threshold = Math.min(innerHeight * 0.35, 200);
      let current = "home";
      for (const id of ["home", "work", "about", "contact"])
        if (
          (document.getElementById(id)?.getBoundingClientRect().top ??
            Infinity) <= threshold
        )
          current = id;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 16)
        current = "contact";
      setActive(current);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    return () => {
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [projectKey]);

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
      if (window.innerWidth > 900) setMenuOpen(false);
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
  const prefix = projectKey ? homePath(lang) : "";
  const motionLabel = deviceReduced
    ? lang === "pt"
      ? "Animações desativadas: seguindo a configuração do dispositivo"
      : "Animations off: follows your device setting"
    : reduced
      ? lang === "pt"
        ? "Ativar animações"
        : "Turn on animations"
      : lang === "pt"
        ? "Desativar animações"
        : "Turn off animations";

  return (
    <>
      <IconDefinitions />
      <a href="#main" className="skip-link">
        {t("Skip to content")}
      </a>
      <header className="site-header" ref={headerRef}>
        <div className="wrap masthead">
          <a
            className="brand"
            href={`${prefix}#home`}
            aria-label={t("Guilherme Nunes, home")}
          >
            <span className="brand-monogram" aria-hidden="true">
              GN
            </span>
            <span className="brand-text">
              <span className="masthead-title">Guilherme Nunes</span>
              <span className="brand-sub">
                {t("Software Engineer · Backend")}
              </span>
            </span>
          </a>

          <nav className="navigation" aria-label={t("Main navigation")}>
            {NAV_ITEMS.map(({ id, label }) => (
              <a
                key={id}
                href={`${prefix}#${id}`}
                className={`nav-link${active === id ? " active" : ""}`}
                aria-current={active === id ? "location" : undefined}
              >
                <span>{t(label)}</span>
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <a
              className="language-toggle ctrl-btn"
              href={projectKey ? projectPath(other, projectKey) : homePath(other)}
              lang={other === "pt" ? "pt-BR" : "en"}
              aria-label={t("Read this portfolio in Portuguese")}
            >
              <span className={lang === "en" ? "active-lang" : undefined}>
                EN
              </span>
              <span aria-hidden="true">/</span>
              <span className={lang === "pt" ? "active-lang" : undefined}>
                PT
              </span>
            </a>

            <button
              id="motion-toggle"
              type="button"
              className="ctrl-btn motion-toggle"
              aria-label={motionLabel}
              title={motionLabel}
              aria-pressed={!reduced}
              disabled={deviceReduced}
              onClick={toggleMotion}
            >
              <span>FX:</span>
              <span className="motion-state">{reduced ? "OFF" : "ON"}</span>
            </button>

            <a className="header-cta" href={`${prefix}#contact`}>
              <span>{t("Let’s talk")}</span>
              <Icon name="arrow" />
            </a>

            <button
              ref={menuButtonRef}
              id="mobile-menu-toggle"
              type="button"
              className="ctrl-btn mobile-menu-btn"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={menuOpen ? t("Close menu") : t("Open menu")}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Icon name={menuOpen ? "close" : "menu"} />
            </button>
          </div>
        </div>

        <div className="mobile-drawer-wrap">
          <nav
            id="mobile-nav-drawer"
            className="mobile-drawer"
            hidden={!menuOpen}
            aria-label={t("Main navigation")}
          >
            {NAV_ITEMS.map(({ id, label }) => (
              <a
                key={id}
                href={`${prefix}#${id}`}
                className={`nav-link${active === id ? " active" : ""}`}
                aria-current={active === id ? "location" : undefined}
                onClick={() => setMenuOpen(false)}
              >
                <span>{t(label)}</span>
                <span className="mono" aria-hidden="true">
                  ↗
                </span>
              </a>
            ))}
            <a
              className="button primary mobile-drawer-cta"
              href={`${prefix}#contact`}
              onClick={() => setMenuOpen(false)}
            >
              <span>{t("Let’s talk")}</span>
              <Icon name="arrow" />
            </a>
          </nav>
        </div>
      </header>
      {children}
      <Footer lang={lang} />
    </>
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
