"use client";
import { translate, resumePath, type Locale } from "@/lib/portfolio/content";
import { usePreferences } from "./preferences";

export function Home({ lang }: { lang: Locale }) {
  const t = (value: string) => translate(lang, value);
  const { notify } = usePreferences();

  const headlineLine1 =
    lang === "pt" ? "Código bem pensado." : "Thoughtful code.";
  const headlineLine2 = lang === "pt" ? "Impacto real." : "Real-world impact.";

  return (
    <main id="main" className="hero-stage" aria-labelledby="hero-title">
      <section className="hero-inner">
        <div className="status-pill">
          <span className="status-dot" aria-hidden="true" />
          <span>{t("Backend Engineer · São Paulo")}</span>
        </div>

        <h1 id="hero-title" className="hero-headline">
          <span className="headline-line">{headlineLine1}</span>
          <span className="headline-accent">{headlineLine2}</span>
        </h1>

        <p className="hero-desc">
          {t(
            "Building reliable backend systems and APIs with Java, Spring Boot, Kotlin, and .NET.",
          )}
        </p>

        <div className="hero-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => notify(t("Selected work section coming soon."))}
          >
            <span>{t("View Work")}</span>
            <span aria-hidden="true">→</span>
          </button>

          <a
            className="btn-secondary resume-link"
            href={resumePath(lang)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={
              lang === "pt" ? "Currículo em PDF (EN)" : "View résumé PDF"
            }
          >
            <span>{t("Résumé")}</span>
          </a>
        </div>

        <div className="hero-links" aria-label="Social links">
          <a
            href="https://github.com/guidonunes"
            target="_blank"
            rel="noopener noreferrer"
          >
            {"GitHub ↗"}
          </a>
          <span className="link-sep" aria-hidden="true">
            ·
          </span>
          <a
            href="https://www.linkedin.com/in/guilhermednunes/"
            target="_blank"
            rel="noopener noreferrer"
          >
            {"LinkedIn ↗"}
          </a>
          <span className="link-sep" aria-hidden="true">
            ·
          </span>
          <a href="mailto:guilherme.augd@gmail.com">{"Email ↗"}</a>
        </div>
      </section>
    </main>
  );
}
