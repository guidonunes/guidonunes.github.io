import { ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import {
  contactLinks,
  projects,
  projectKeys,
  projectPath,
  resumePath,
  translate,
  type Locale,
  type ProjectKey,
} from "@/lib/portfolio/content";
import { homeSectionPath } from "@/lib/portfolio/navigation";
import { ArchitectureBlueprint, diagramNodes } from "./architecture-blueprint";
import { CaseChapters, type CaseChapter } from "./case-chapters";
import { CaseFigureViewer } from "./case-figure-viewer";
import { CopyLink } from "./copy-link";
import { TrackedLink } from "./tracked-link";
import type { ReactNode } from "react";

const number = (index: number) => String(index + 1).padStart(2, "0");
const sectionLabels = {
  overview: "Overview",
  architecture: "Architecture",
  decisions: "Engineering decisions",
  delivery: "Delivery",
  evidence: "Evidence",
  sources: "Sources",
};

function Chapter({ chapter, index, children }: { chapter: CaseChapter; index: number; children: ReactNode }) {
  return (
    <section id={chapter.id} className="case-section" aria-labelledby={`${chapter.id}-title`} tabIndex={-1}>
      <header className="case-section-heading">
        <span className="case-section-number" aria-hidden="true">{number(index)} /</span>
        <h2 id={`${chapter.id}-title`}>{chapter.label}</h2>
      </header>
      {children}
    </section>
  );
}

function BlueprintFigure({ id, title, nodes, lang, linear, caption, original }: {
  id: string;
  title: string;
  nodes: string[][];
  lang: Locale;
  linear?: boolean;
  caption?: string;
  original?: string;
}) {
  const t = (key: string) => translate(lang, key);
  return (
    <figure className="case-figure">
      <div className="case-visual case-blueprint">
        <CaseFigureViewer title={title} expand={t("Expand")} closeLabel={t("Close viewer")}>
          <div className="case-blueprint case-blueprint-expanded">
            <ArchitectureBlueprint id={`${id}-expanded`} nodes={nodes} linear={linear} />
          </div>
          {caption && <p className="case-viewer-caption">{caption}</p>}
          {original && <a className="case-viewer-caption case-resource" href={original} target="_blank" rel="noopener noreferrer">
            {t("Open original diagram")} <ArrowUpRight size={15} aria-hidden="true" />
          </a>}
        </CaseFigureViewer>
        <div className="case-blueprint-label">{title}</div>
        <ArchitectureBlueprint id={id} nodes={nodes} linear={linear} />
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function CaseStudy({ lang, projectKey }: { lang: Locale; projectKey: ProjectKey }) {
  const project = projects[projectKey];
  const content = project[lang];
  const t = (key: string) => translate(lang, key);
  const order = projectKeys.indexOf(projectKey);
  const previous = projectKeys[order - 1];
  const next = projectKeys[order + 1];
  const work = homeSectionPath(lang, "work");
  const evidence = "evidence" in content ? content.evidence : null;
  const evidenceSource = evidence ? project.sources[evidence.sourceIndex] : undefined;
  const details = "caseStudy" in project ? project.caseStudy : null;
  const nodes = diagramNodes(content.diagram);
  const runtime = details ? [nodes[0], nodes[1], nodes[2 + details.runtimeDependency]] : nodes;
  const analyticsContext = { project_id: projectKey, site_language: lang, section: "case_study" } as const;
  const chapters = Object.entries(sectionLabels)
    .filter(([id]) => (id !== "evidence" || evidence) && (id !== "sources" || project.sources.length))
    .map(([id, label]) => ({ id, label: t(label) }));

  function chapter(id: keyof typeof sectionLabels, children: ReactNode) {
    const index = chapters.findIndex((entry) => entry.id === id);
    return <Chapter chapter={chapters[index]} index={index}>{children}</Chapter>;
  }

  return (
    <main id="main" className="case-main" tabIndex={-1}>
      <header className="case-heading">
        <a className="case-back" href={work}><ArrowLeft size={16} aria-hidden="true" />{t("Back to selected work")}</a>
        <p className="case-eyebrow">{t("Case study")} <span aria-hidden="true">/</span> {number(order)}</p>
        <h1>{project.title}</h1>
        <p className="case-lead">{content.lead}</p>
        <div className="case-details">
          <dl className="case-metadata">
            <div><dt>{t("Context")}</dt><dd>{content.type}</dd></div>
            <div><dt>{t(/\d{4}/.test(content.period) ? "Project period" : "Format")}</dt><dd>{content.period}</dd></div>
          </dl>
          <div className="case-stack">
            <p id="case-stack-label">{t("Technology stack")}</p>
            <ul className="explorer-tags" aria-labelledby="case-stack-label">
              {project.tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
          </div>
        </div>
        <div className="case-actions">
          <TrackedLink
            className="case-repository"
            href={project.repository ?? `${contactLinks.email}?subject=${encodeURIComponent(project.title)}`}
            analytics={{ name: project.repository ? "github_clicked" : "email_clicked", params: { ...analyticsContext, link_location: "case_header" } }}
            target={project.repository ? "_blank" : undefined}
            rel={project.repository ? "noopener noreferrer" : undefined}
          >
            {t(project.repository ? "Explore repository" : "Ask me about the project")} <ArrowUpRight size={16} aria-hidden="true" />
          </TrackedLink>
          <CopyLink lang={lang} path={projectPath(lang, projectKey)} />
        </div>
      </header>

      <div className="case-reading">
        <CaseChapters chapters={chapters} label={t("On this page")} />
        <article className="case-article" aria-label={project.title}>
          {chapter("overview", (
            <div className="case-overview">
              <div>
                <p className="case-eyebrow" aria-hidden="true">01.1</p>
                <h3>{t("The problem")}</h3>
                <p>{content.problem}</p>
              </div>
              <div>
                <p className="case-eyebrow" aria-hidden="true">01.2</p>
                <h3>{t("My contribution")}</h3>
                <p>{content.role}</p>
              </div>
            </div>
          ))}

          {chapter("architecture", (
            <>
              <div className={details ? "case-blueprint-pair" : undefined}>
                <BlueprintFigure
                  id={`case-${projectKey}-architecture`}
                  title={t(details ? "Runtime architecture" : "System components")}
                  nodes={runtime}
                  lang={lang}
                  linear={Boolean(details)}
                  caption={details ? t("Application request path and active persistence.") : content.diagramNote}
                  original={details ? undefined : `/assets/${projectKey}-architecture-${lang}.svg`}
                />
                {details && (
                  <BlueprintFigure
                    id={`case-${projectKey}-delivery`}
                    title={t("Delivery workflow")}
                    nodes={details.deliverySteps[lang]}
                    lang={lang}
                    linear
                    caption={t("A failed staging verification blocks production. Each environment uses separate data resources.")}
                  />
                )}
              </div>
              {details && (
                <p className="case-technical-note">
                  <strong>{t("Integration testing")}</strong>
                  {t("Testcontainers runs a disposable MongoDB container for integration tests.")}
                </p>
              )}
            </>
          ))}

          {chapter("decisions", (
            <ol className="case-decisions">
              {content.decisions.map((decision, index) => (
                <li className="case-decision" key={decision.title} style={{ animationDelay: `${index * 45}ms` }}>
                  <span aria-hidden="true">{number(index)}</span>
                  <div><h3>{decision.title}</h3><p>{decision.body}</p></div>
                </li>
              ))}
            </ol>
          ))}

          {chapter("delivery", (
            <>
              {details && (
                <dl className="case-metrics">
                  {details.outcomeMetrics.map(({ value, label, detail }) => (
                    <div key={label}>
                      <dt>{t(label)}</dt>
                      <dd><strong>{value}</strong><span>{t(detail)}</span></dd>
                    </div>
                  ))}
                </dl>
              )}
              <ul className="case-outcomes">
                {content.outcomes.map((outcome) => <li key={outcome}>{outcome}</li>)}
              </ul>
              <p className="case-technical-note">{content.note}</p>
            </>
          ))}

          {evidence && chapter("evidence", (
            <figure className="case-figure case-evidence">
              <div className="case-visual">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={evidence.image} width="1717" height="927" alt={evidence.alt} loading="lazy" decoding="async" />
                <CaseFigureViewer title={t("Recorded pipeline run")} expand={t("Expand")} closeLabel={t("Close viewer")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={evidence.image} width="1717" height="927" alt={evidence.alt} loading="lazy" decoding="async" />
                  <a className="case-viewer-caption case-resource" href={evidence.image} target="_blank" rel="noopener noreferrer">
                    {t("Open original image")} <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                </CaseFigureViewer>
              </div>
              <figcaption>
                <div className="case-figure-details">
                  <time dateTime={evidence.date}>
                    {new Intl.DateTimeFormat(lang === "pt" ? "pt-BR" : "en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(evidence.date))}
                  </time>
                  {evidenceSource && <TrackedLink className="case-resource" href={evidenceSource.url} target="_blank" rel="noopener noreferrer" analytics={evidenceSource.url.startsWith("https://github.com/") ? { name: "github_clicked", params: { ...analyticsContext, link_location: "case_evidence" } } : undefined}>
                    {t("View original pipeline run")} <ArrowUpRight size={14} aria-hidden="true" />
                  </TrackedLink>}
                </div>
                {evidence.caption}
              </figcaption>
            </figure>
          ))}

          {project.sources.length > 0 && chapter("sources", (
            <ul className="case-sources">
              {project.sources.map((source) => (
                <li key={source.url}>
                  <TrackedLink className="case-resource" href={source.url} target="_blank" rel="noopener noreferrer" analytics={source.url.startsWith("https://github.com/") ? { name: "github_clicked", params: { ...analyticsContext, link_location: "case_sources" } } : undefined}>
                    {source[lang]} <ArrowUpRight size={16} aria-hidden="true" />
                  </TrackedLink>
                </li>
              ))}
            </ul>
          ))}
        </article>
      </div>

      <nav className="case-bottom" aria-label={t("Project navigation")}>
        <div className="case-siblings">
          {previous && <TrackedLink className="case-previous" href={projectPath(lang, previous)} analytics={{ name: "case_study_opened", params: { ...analyticsContext, project_id: previous, link_location: "case_navigation" } }}>
            <span>{t("Previous project")}</span><strong><ArrowLeft size={18} aria-hidden="true" />{projects[previous].title}</strong>
          </TrackedLink>}
          {next && <TrackedLink className="case-next" href={projectPath(lang, next)} analytics={{ name: "case_study_opened", params: { ...analyticsContext, project_id: next, link_location: "case_navigation" } }}>
            <span>{t("Next project")}</span><strong>{projects[next].title}<ArrowRight size={18} aria-hidden="true" /></strong>
          </TrackedLink>}
        </div>
        <div className="case-bottom-links">
          <a href={work}>{t("Back to selected work")} <ArrowDownRight size={15} aria-hidden="true" /></a>
          <TrackedLink className="resume-link" href={resumePath(lang)} target="_blank" rel="noopener noreferrer" analytics={{ name: "resume_clicked", params: { ...analyticsContext, resume_language: lang, link_location: "case_navigation" } }}>
            {t("View résumé")} · PDF <ArrowUpRight size={15} aria-hidden="true" />
          </TrackedLink>
        </div>
      </nav>
    </main>
  );
}
