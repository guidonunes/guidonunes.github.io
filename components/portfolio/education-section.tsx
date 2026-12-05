"use client";

import Image from "next/image";
import { ArrowUpRight, Plus } from "lucide-react";
import { useEffect, useRef, type CSSProperties } from "react";
import { translate, type Locale } from "@/lib/portfolio/content";
import { education, type EducationEntry } from "@/lib/portfolio/education";
import { TrackedLink } from "./tracked-link";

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

function CourseLabel({ programme, institution }: { programme: string; institution: string }) {
  return (
    <span className="education-course">
      <span className="education-course-title">{programme}</span>
      <span className="education-institution">{institution}</span>
    </span>
  );
}

function ProfessionalRecord({ entry, lang }: { entry: EducationEntry; lang: Locale }) {
  const { id, institution, programme, topics, additionalCourses, credentialUrl } = entry;
  const expandable = topics || additionalCourses?.length || credentialUrl;
  const label = <CourseLabel programme={translate(lang, programme)} institution={institution} />;

  return (
    <li>
      {expandable ? (
        <details className="education-disclosure" name="education-professional">
          <summary className="education-index-label">
            {label}<Plus className="education-disclosure-icon" size={16} aria-hidden="true" />
          </summary>
          <div className="education-disclosure-body">
            {topics && <p>{translate(lang, topics)}</p>}
            {!!additionalCourses?.length && (
              <ul className="education-additional-courses" role="list">
                {additionalCourses.map((course) => (
                  <li key={course.programme}>
                    <strong>{translate(lang, course.programme)}</strong>
                    {course.topics && <p>{translate(lang, course.topics)}</p>}
                  </li>
                ))}
              </ul>
            )}
            {credentialUrl && (
              <TrackedLink className="education-credential" href={credentialUrl} analytics={{ name: "credential_clicked", params: { credential_id: id, site_language: lang, section: "education", link_location: "credential" } }}>
                {translate(lang, "Verify credential")}<ArrowUpRight size={14} aria-hidden="true" />
              </TrackedLink>
            )}
          </div>
        </details>
      ) : (
        <div className="education-index-label">
          {label}
        </div>
      )}
    </li>
  );
}

export function EducationSection({ lang }: { lang: Locale }) {
  const section = useRef<HTMLElement>(null);
  const t = (value: string) => translate(lang, value);

  useEffect(() => {
    const targets = section.current?.querySelectorAll<HTMLElement>("[data-education-reveal]");
    if (!targets || !("IntersectionObserver" in window)) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        (target as HTMLElement).dataset.entered = reduced.matches ? "still" : "motion";
        observer.unobserve(target);
      }
    }, { threshold: 0.15 });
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

      <div className="education-supporting">
        <section aria-labelledby="education-professional-title">
          <h3 id="education-professional-title" className="education-area-heading">{t("Professional Development")}</h3>
          <ul className="education-index" role="list">
            {education.professional.map((entry) => <ProfessionalRecord key={entry.id} entry={entry} lang={lang} />)}
          </ul>
        </section>

        <section aria-labelledby="education-international-title">
          <h3 id="education-international-title" className="education-area-heading">{t("International Education")}</h3>
          <ul className="education-index" role="list">
            {education.international.map((entry) => {
              const institution = entry.displayInstitution ?? entry.institution;
              const metadata = entry.location ? `${institution} · ${t(entry.location)}` : institution;
              return (
                <li key={entry.id} className="education-index-label">
                  <CourseLabel programme={t(entry.programme)} institution={metadata} />
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </section>
  );
}
