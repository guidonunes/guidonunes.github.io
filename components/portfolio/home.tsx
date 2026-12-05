"use client";
import Image from "next/image";
import { contactLinks, translate, resumePath, type Locale } from "@/lib/portfolio/content";
import { ProjectExplorer } from "./project-explorer";
import { AboutSection } from "./about-section";
import { TechnicalToolkit } from "./technical-toolkit";
import { EducationSection } from "./education-section";
import { ContactSection } from "./contact-section";
import { TrackedLink } from "./tracked-link";

// Local, unmodified brand assets from brand.github.com/foundations/logo,
// brand.linkedin.com/downloads, and workspace.google.com/products/gmail/.
export function Home({ lang }: { lang: Locale }) {
  const t = (value: string) => translate(lang, value);

  const headlineLine1 =
    lang === "pt" ? "Engenharia de Software" : "Engineering Software";
  const headlineLine2 = lang === "pt" ? "Além do Código" : "Beyond Code";

  return (
    <main id="main" tabIndex={-1}>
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
          <TrackedLink className="btn-primary" href="#work" analytics={{ name: "view_work_clicked", params: { site_language: lang, section: "hero", link_location: "primary_action" } }}>
            <span>{t("View Work")}</span>
          </TrackedLink>

          <TrackedLink
            className="btn-secondary resume-link"
            href={resumePath(lang)}
            analytics={{ name: "resume_clicked", params: { site_language: lang, section: "hero", link_location: "primary_action" } }}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={
              lang === "pt" ? "Currículo em PDF (EN)" : "View résumé PDF"
            }
          >
            <span>{t("Résumé")}</span>
          </TrackedLink>
        </div>

        <div className="hero-links" aria-label="Social links">
          <TrackedLink
            href={contactLinks.github}
            analytics={{ name: "github_clicked", params: { site_language: lang, section: "hero", link_location: "social_links" } }}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image className="social-brand-icon" src="/assets/brands/github-white.svg" alt="" aria-hidden="true" width={18} height={18} unoptimized />
            {"GitHub"}
          </TrackedLink>
          <span className="link-sep" aria-hidden="true">
            ·
          </span>
          <TrackedLink
            href={contactLinks.linkedin}
            analytics={{ name: "linkedin_clicked", params: { site_language: lang, section: "hero", link_location: "social_links" } }}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image className="social-brand-icon" src="/assets/brands/linkedin-white.png" alt="" aria-hidden="true" width={18} height={18} unoptimized />
            {"LinkedIn"}
          </TrackedLink>
          <span className="link-sep" aria-hidden="true">
            ·
          </span>
          <TrackedLink href={contactLinks.email} analytics={{ name: "email_clicked", params: { site_language: lang, section: "hero", link_location: "social_links" } }}>
            <Image className="social-brand-icon gmail-brand-icon" src="/assets/brands/gmail.svg" alt="" aria-hidden="true" width={18} height={18} unoptimized />
            {"Email"}
          </TrackedLink>
        </div>
      </div>
      </section>
      <ProjectExplorer lang={lang} />
      <AboutSection lang={lang} />
      <TechnicalToolkit lang={lang} />
      <EducationSection lang={lang} />
      <ContactSection lang={lang} />
    </main>
  );
}
