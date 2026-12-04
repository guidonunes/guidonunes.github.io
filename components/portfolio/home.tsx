"use client";
import Image from "next/image";
import { translate, resumePath, type Locale } from "@/lib/portfolio/content";
import { ProjectExplorer } from "./project-explorer";
import { AboutSection } from "./about-section";

// Local, unmodified brand assets from brand.github.com/foundations/logo,
// brand.linkedin.com/downloads, and workspace.google.com/products/gmail/.
export function Home({ lang }: { lang: Locale }) {
  const t = (value: string) => translate(lang, value);

  const headlineLine1 =
    lang === "pt" ? "Engenharia de Software." : "Engineering Software.";
  const headlineLine2 = lang === "pt" ? "Além do Código." : "Beyond Code.";

  return (
    <main id="main">
      <section className="hero-stage" aria-labelledby="hero-title">
      <div className="hero-inner">
        <h1 id="hero-title" className="hero-headline">
          <span className="headline-mask">
            <span className="headline-line">{headlineLine1}</span>
          </span>
          <span className="headline-mask">
            <span className="headline-accent">{headlineLine2}</span>
          </span>
        </h1>

        <p className="hero-desc">
          {t(
            "Building backend systems and APIs with a focus on reliability, maintainability, and clean architecture.",
          )}
        </p>

        <div className="hero-actions">
          <a className="btn-primary" href="#work">
            <span>{t("View Work")}</span>
          </a>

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
            {"GitHub"}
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
            {"LinkedIn"}
          </a>
          <span className="link-sep" aria-hidden="true">
            ·
          </span>
          <a href="mailto:guilherme.augd@gmail.com">
            <Image className="social-brand-icon gmail-brand-icon" src="/assets/brands/gmail.svg" alt="" aria-hidden="true" width={18} height={18} unoptimized />
            {"Email"}
          </a>
        </div>
      </div>
      </section>
      <ProjectExplorer lang={lang} />
      <AboutSection lang={lang} />
    </main>
  );
}
