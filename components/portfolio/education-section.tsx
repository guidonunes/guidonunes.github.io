"use client";

import Image from "next/image";
import { stagger, useAnimate } from "framer-motion";
import { useEffect, useRef, type CSSProperties } from "react";
import { translate, type Locale } from "@/lib/portfolio/content";
import { education, type EducationEntry } from "@/lib/portfolio/education";

function EducationPeriod({ entry, lang }: { entry: EducationEntry; lang: Locale }) {
  const { startDate, completionDate, expectedCompletionDate } = entry;
  const startYear = startDate?.year;
  const endYear = (completionDate ?? expectedCompletionDate)?.year;
  const expectedLabel = expectedCompletionDate && !completionDate
    ? `${translate(lang, "Expected")} ${endYear}`
    : undefined;
  if (!startYear && !endYear) return null;

  return (
    <span className="education-period">
      {startYear && <time dateTime={String(startYear)}>{startYear}</time>}
      {endYear && endYear !== startYear && (
        <>{startYear && " – "}<time dateTime={String(endYear)} aria-label={expectedLabel}>{endYear}</time></>
      )}
    </span>
  );
}

function AcademicRecord({ entry, lang }: { entry: EducationEntry; lang: Locale }) {
  const current = entry.status === "in-progress";
  const { logo } = entry;

  return (
    <li className="education-record" data-institution={entry.id} aria-current={current ? "step" : undefined}>
      <span className="education-node" aria-hidden="true" />
      {logo && (
        <Image
          className="education-logo"
          src={logo.src}
          width={logo.width}
          height={logo.height}
          alt=""
          aria-hidden="true"
          unoptimized
        />
      )}
      <div className="education-record-heading">
        <p className="education-institution">{entry.institution}{entry.location && ` · ${translate(lang, entry.location)}`}</p>
        <h3>{translate(lang, entry.programme)}</h3>
      </div>
      <div className="education-record-meta">
        {current
          ? <span className="education-status">{translate(lang, "IN PROGRESS")}</span>
          : <EducationPeriod entry={entry} lang={lang} />}
      </div>
    </li>
  );
}

export function EducationSection({ lang }: { lang: Locale }) {
  const section = useRef<HTMLElement>(null);
  const [locations, animateLocations] = useAnimate<HTMLUListElement>();
  const t = (value: string) => translate(lang, value);

  useEffect(() => {
    const targets = section.current?.querySelectorAll<HTMLElement>("[data-education-reveal]");
    if (!targets || !("IntersectionObserver" in window)) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let locationsReveal: ReturnType<typeof animateLocations> | undefined;
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        (target as HTMLElement).dataset.entered = reduced.matches ? "still" : "motion";
        observer.unobserve(target);
        if (target === locations.current && !reduced.matches) {
          locationsReveal = animateLocations(".education-location", { opacity: [0, 1], y: [6, 0] }, {
            duration: 0.38,
            delay: stagger(0.09),
            ease: [0.22, 1, 0.36, 1],
          });
        }
      }
    }, { threshold: 0.15 });
    const settle = () => {
      if (!reduced.matches) return;
      locationsReveal?.complete();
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
  }, [animateLocations, locations]);

  return (
    <section id="education" className="education-section" ref={section} aria-labelledby="education-title" tabIndex={-1}>
      <header className="education-heading" data-education-reveal>
        <p className="education-eyebrow">{t("EDUCATION & DEVELOPMENT")}<span aria-hidden="true" /></p>
        <h2 id="education-title"><span>{t("Continuous")}</span>{" "}<span className="education-heading-accent">{t("learning")}</span></h2>
      </header>

      <section className="education-technical" aria-label={t("Technical Education")}>
        <ol
          className="education-records"
          role="list"
          data-education-reveal
          style={{ "--education-record-count": education.technical.length } as CSSProperties}
        >
          {[...education.technical].reverse().map((entry) => <AcademicRecord key={entry.id} entry={entry} lang={lang} />)}
        </ol>
      </section>

      <section className="education-international" aria-labelledby="education-international-title">
        <h3 id="education-international-title" className="education-area-heading">{t("International Education")}</h3>
        <ul className="education-locations" role="list" data-education-reveal ref={locations}>
          {education.international.map(({ id, country, city, programme, institution }) => (
            <li key={id} className="education-location">
              <p className="education-country">{t(country)}</p>
              <h4 className="education-city">{t(city)}<span>.</span></h4>
              <span className="education-divider" aria-hidden="true" />
              <p className="education-course-title">{t(programme)}</p>
              <p className="education-institution">{institution}</p>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}
