"use client";
import Image from "next/image";
import { translate, resumePath, type Locale } from "@/lib/portfolio/content";
import { usePreferences } from "./preferences";

// Local, unmodified brand assets from brand.github.com/foundations/logo,
// brand.linkedin.com/downloads, and workspace.google.com/products/gmail/.
export function Home({ lang }: { lang: Locale }) {
  const t = (value: string) => translate(lang, value);
  const { notify } = usePreferences();

  const headlineLine1 =
    lang === "pt" ? "Código bem pensado." : "Thoughtful code.";
  const headlineLine2 = lang === "pt" ? "Impacto real." : "Real-world impact.";

  return (
    <main id="main" className="hero-stage" aria-labelledby="hero-title">
      <section className="hero-inner">
      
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
            <span className="social-brand-icon themed-brand-icon" aria-hidden="true">
              <Image className="brand-mark-dark" src="/assets/brands/github-white.svg" alt="" width={18} height={18} unoptimized />
              <Image className="brand-mark-light" src="/assets/brands/github-black.svg" alt="" width={18} height={18} unoptimized />
            </span>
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
            <span className="social-brand-icon themed-brand-icon" aria-hidden="true">
              <Image className="brand-mark-dark" src="/assets/brands/linkedin-white.png" alt="" width={18} height={18} unoptimized />
              <Image className="brand-mark-light" src="/assets/brands/linkedin-black.png" alt="" width={18} height={18} unoptimized />
            </span>
            {"LinkedIn ↗"}
          </a>
          <span className="link-sep" aria-hidden="true">
            ·
          </span>
          <a href="mailto:guilherme.augd@gmail.com">
            <Image className="social-brand-icon gmail-brand-icon" src="/assets/brands/gmail.svg" alt="" aria-hidden="true" width={18} height={18} unoptimized />
            {"Email ↗"}
          </a>
        </div>
      </section>
    </main>
  );
}
