"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { contactLinks, resumePath, translate, type Locale } from "@/lib/portfolio/content";

const professionalLinks = [
  { label: "GitHub", href: contactLinks.github, icon: "/assets/brands/github-white.svg" },
  { label: "LinkedIn", href: contactLinks.linkedin, icon: "/assets/brands/linkedin-white.png" },
  { label: "Email", href: contactLinks.email, icon: "/assets/brands/gmail.svg" },
] as const;

export function ContactSection({ lang }: { lang: Locale }) {
  const section = useRef<HTMLElement>(null);
  const t = (value: string) => translate(lang, value);

  useEffect(() => {
    const target = section.current;
    if (!target || target.dataset.entered || !("IntersectionObserver" in window)) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      target.dataset.entered = reduced.matches ? "still" : "motion";
      observer.disconnect();
    }, { threshold: 0.15 });
    const settle = () => {
      if (reduced.matches && target.dataset.entered) target.dataset.entered = "still";
    };

    observer.observe(target);
    reduced.addEventListener("change", settle);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", settle);
    };
  }, []);

  return (
    <section
      id="contact"
      className="contact-section"
      ref={section}
      aria-labelledby="contact-title"
      tabIndex={-1}
    >
      <div className="contact-atmosphere" aria-hidden="true" />
      <header className="contact-heading">
        <p className="contact-eyebrow">{t("CONTACT")}<span aria-hidden="true" /></p>
        <h2 id="contact-title"><span>{t("Open to new")}</span>{" "}<span className="contact-heading-accent">{t("challenges")}</span></h2>
      </header>
      <p className="contact-description">
        {t("Open to software engineering opportunities, technical conversations and collaboration.")}
      </p>
      <div className="contact-actions">
        <a className="btn-primary contact-primary" href={contactLinks.email}>
          {t("Get in touch")}
        </a>
        <a
          className="btn-secondary contact-resume resume-link"
          href={resumePath(lang)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("View résumé (PDF)")}
        >
          {t("View résumé")}
        </a>
      </div>
      <nav aria-label={t("Professional links")}>
        <ul className="contact-links" role="list">
          {professionalLinks.map(({ label, href, icon }) => (
            <li key={label}>
              <a
                href={href}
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
                {t(label)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
