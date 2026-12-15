"use client";
import { Fragment, useRef, useState } from "react";
import Image from "next/image";
import { contactLinks, translate, resumePath, type Locale } from "@/lib/portfolio/content";
import { ActionLink } from "./action-link";
import { HeroBackground } from "./hero-background";
import { FeaturedProjects } from "./featured-projects";
import { AboutSection } from "./about-section";
import { TechnicalToolkit } from "./technical-toolkit";
import { EducationSection } from "./education-section";
import { ContactSection } from "./contact-section";
import { TrackedLink } from "./tracked-link";
import { useHomeHandoffs } from "./use-home-handoffs";

// Local brand assets from GitHub, LinkedIn and Google Workspace.
export function Home({ lang }: { lang: Locale }) {
  const main = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(false);
  useHomeHandoffs(main, lang, paused);
  const t = (value: string) => translate(lang, value);

  const headlineLine1 =
    lang === "pt" ? "Engenharia de Software" : "Engineering Software";
  const headlineLine2 = lang === "pt" ? "Além do Código" : "Beyond Code";

  return (
    <main id="main" ref={main} tabIndex={-1}>
      <section
        className="hero-stage"
        aria-labelledby="hero-title"
        onAnimationEnd={(event) => {
          if (
            event.animationName === "hero-control-rise" &&
            event.target instanceof Element &&
            event.target.matches(".hero-links > a:last-child")
          ) {
            event.currentTarget.toggleAttribute("data-intro-settled", true);
          }
        }}
      >
      <div className="hero-inner">
        <h1 id="hero-title" className="hero-headline">
          <span className="headline-line">
            {headlineLine1.split(" ").map((word, index) => (
              <Fragment key={word}>
                {index > 0 && " "}
                <span className="headline-word-mask"><span>{word}</span></span>
              </Fragment>
            ))}
          </span>{" "}
          <span className="headline-accent-mask">
            <span className="headline-accent">{headlineLine2}</span>
          </span>
        </h1>

        <p className="hero-desc">
          {t(
            "Building backend systems and APIs with a focus on reliability, maintainability, and clean architecture.",
          )}
        </p>

        <div className="hero-actions">
          <ActionLink variant="primary" href="#work" analytics={{ name: "view_work_clicked", params: { site_language: lang, section: "hero", link_location: "primary_action" } }}>
            {t("View Work")}
          </ActionLink>

          <ActionLink
            variant="secondary"
            className="resume-link"
            href={resumePath(lang)}
            analytics={{ name: "resume_clicked", params: { site_language: lang, resume_language: lang, section: "hero", link_location: "primary_action" } }}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("View résumé (PDF)")}
          >
            {t("Résumé")}
          </ActionLink>
        </div>

        <div className="hero-links" role="group" aria-label={t("Social links")}>
          <TrackedLink
            href={contactLinks.github}
            analytics={{ name: "github_clicked", params: { site_language: lang, section: "hero", link_location: "social_links" } }}
            aria-label="GitHub"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image className="social-brand-icon" src="/assets/brands/github-white.svg" alt="" aria-hidden="true" width={18} height={18} unoptimized />
          </TrackedLink>
          <TrackedLink
            href={contactLinks.linkedin}
            analytics={{ name: "linkedin_clicked", params: { site_language: lang, section: "hero", link_location: "social_links" } }}
            aria-label="LinkedIn"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Image className="social-brand-icon" src="/assets/brands/linkedin-white.webp" alt="" aria-hidden="true" width={18} height={18} unoptimized />
          </TrackedLink>
          <TrackedLink
            href={contactLinks.email}
            analytics={{ name: "email_clicked", params: { site_language: lang, section: "hero", link_location: "social_links" } }}
            aria-label={t("Email")}
          >
            <Image className="social-brand-icon gmail-brand-icon" src="/assets/brands/gmail.svg" alt="" aria-hidden="true" width={18} height={18} unoptimized />
          </TrackedLink>
        </div>
      </div>
      <HeroBackground lang={lang} paused={paused} onToggleMotion={() => setPaused(value => !value)} />
      </section>
      <FeaturedProjects lang={lang} />
      <AboutSection lang={lang} />
      <TechnicalToolkit lang={lang} paused={paused} />
      <EducationSection lang={lang} />
      <ContactSection lang={lang} />
    </main>
  );
}
