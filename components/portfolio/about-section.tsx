"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { resumePath, translate, type Locale } from "@/lib/portfolio/content";
import { TrackedLink } from "./tracked-link";

const narrative = [
  "My experience in law has shaped how I analyze complex problems, evaluate alternatives and approach decision-making.",
  "Today, my focus is backend engineering, with a particular interest in software architecture, reliable systems and maintainability.",
  "I'm driven by practical solutions rather than technical complexity for its own sake. To me, good engineering means understanding the problem, evaluating trade-offs and choosing the approach that best fits the context.",
];

const journey = ["Law", "Software Development", "Software Engineering"];

export function AboutSection({ lang }: { lang: Locale }) {
  const section = useRef<HTMLElement>(null);
  const t = (key: string) => translate(lang, key);

  useEffect(() => {
    const targets = section.current?.querySelectorAll<HTMLElement>("[data-about-reveal]");
    if (!targets || !("IntersectionObserver" in window)) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute("data-entered", reduced.matches ? "still" : "motion");
        observer.unobserve(target);
      }
    }, { threshold: 0.1 });

    const settle = () => {
      if (!reduced.matches) return;
      for (const target of targets) {
        if (target.dataset.entered) target.dataset.entered = "still";
      }
    };
    for (const target of targets) {
      if (!target.dataset.entered) observer.observe(target);
    }
    reduced.addEventListener("change", settle);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change", settle);
    };
  }, []);

  return (
    <section id="about" className="about-section" ref={section} aria-labelledby="about-title" tabIndex={-1}>
      <header className="about-heading" data-about-reveal>
        <p className="about-eyebrow">{t("ABOUT")}<span aria-hidden="true" /></p>
        <h2 id="about-title">
          <span>{t("A different path to")}</span>{" "}
          <span className="about-heading-accent">{t("engineering")}</span>
        </h2>
      </header>

      <div className="about-intro">
        <figure className="about-portrait" data-about-reveal>
          <div className="about-portrait-media">
            {/* The static export ships the available sizes as pre-encoded WebP files. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="about-photo"
              src="/assets/about-640.webp"
              srcSet="/assets/about-512.webp 512w, /assets/about-640.webp 640w, /assets/about-1071.webp 1071w"
              sizes="auto, (max-width: 820px) min(285px, calc(100vw - 40px)), calc((min(1124px, 100vw - 48px) - clamp(34px, 5.2vw, 74px)) / 3)"
              width={1071}
              height={1469}
              alt={t("Portrait of Guilherme Nunes")}
              loading="lazy"
              decoding="async"
              onError={(event) => { event.currentTarget.hidden = true; }}
            />
          </div>
        </figure>

        <div className="about-narrative">
          <div className="about-copy" data-about-reveal>
            <p className="about-opening"><strong>{t("My background brings together law and software engineering")}</strong></p>
            {narrative.map((paragraph) => <p key={paragraph}>{t(paragraph)}</p>)}
          </div>

          <div className="about-journey" data-about-reveal>
            <div className="about-journey-track" aria-hidden="true"><span className="about-journey-pulse" /></div>
            <ol className="about-journey-steps" aria-label={t("Professional journey")}>
              {journey.map((stage) => <li key={stage}>{t(stage)}</li>)}
            </ol>
          </div>
          <TrackedLink
            className="about-resume resume-link"
            href={resumePath(lang)}
            analytics={{ name: "resume_clicked", params: { site_language: lang, resume_language: lang, section: "about", link_location: "biography" } }}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("View résumé (PDF)")}
          >
            {t("View résumé")} <ArrowUpRight size={15} aria-hidden="true" />
          </TrackedLink>
        </div>
      </div>
    </section>
  );
}
