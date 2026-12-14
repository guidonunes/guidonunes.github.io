"use client";

import Image from "next/image";
import { contactLinks, resumePath, translate, type Locale } from "@/lib/portfolio/content";
import { ActionLink } from "./action-link";
import { TrackedLink } from "./tracked-link";

const professionalLinks = [
  { label: "GitHub", href: contactLinks.github, icon: "/assets/brands/github-white.svg", event: "github_clicked" },
  { label: "LinkedIn", href: contactLinks.linkedin, icon: "/assets/brands/linkedin-white.webp", event: "linkedin_clicked" },
  { label: "Email", href: contactLinks.email, icon: "/assets/brands/gmail.svg", event: "email_clicked" },
] as const;

export function ContactSection({ lang }: { lang: Locale }) {
  const t = (value: string) => translate(lang, value);

  return (
    <section
      id="contact"
      className="contact-section"
      aria-labelledby="contact-title"
      tabIndex={-1}
    >
      <div className="contact-atmosphere" aria-hidden="true" />
      <header className="contact-heading">
        <p className="contact-eyebrow">{t("CONTACT")}<span aria-hidden="true" /></p>
        <h2 id="contact-title"><span>{t("Let's")}</span>{" "}<span className="contact-heading-accent">{t("connect")}</span></h2>
      </header>
      <p className="contact-description">
        {t("Open to software engineering opportunities, technical conversations and collaboration.")}
      </p>
      <div className="contact-actions">
        <ActionLink variant="primary" className="contact-primary" href={contactLinks.email} analytics={{ name: "email_clicked", params: { site_language: lang, section: "contact", link_location: "primary_action" } }}>
          {t("Get in touch")}
        </ActionLink>
        <ActionLink
          variant="secondary"
          className="contact-resume resume-link"
          href={resumePath(lang)}
          analytics={{ name: "resume_clicked", params: { site_language: lang, resume_language: lang, section: "contact", link_location: "primary_action" } }}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("View résumé (PDF)")}
        >
          {t("View résumé")}
        </ActionLink>
      </div>
      <nav aria-label={t("Professional links")}>
        <ul className="contact-links" role="list">
          {professionalLinks.map(({ label, href, icon, event }) => (
            <li key={label}>
              <TrackedLink
                href={href}
                analytics={{ name: event, params: { site_language: lang, section: "contact", link_location: "social_links" } }}
                aria-label={t(label)}
                target={label === "Email" ? undefined : "_blank"}
                rel={label === "Email" ? undefined : "noopener noreferrer"}
              >
                <Image
                  className={label === "Email" ? "social-brand-icon gmail-brand-icon" : "social-brand-icon"}
                  src={icon}
                  alt=""
                  aria-hidden="true"
                  width={18}
                  height={18}
                  unoptimized
                />
              </TrackedLink>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
