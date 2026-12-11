import type { CSSProperties } from "react";
import { projects, projectKeys, projectPath, translate, type Locale, type ProjectKey } from "@/lib/portfolio/content";
import { ArchitectureBlueprint, diagramNodes } from "./architecture-blueprint";
import { TrackedLink } from "./tracked-link";

const previewCaptions: Partial<Record<ProjectKey, string>> = {
  p1grid: "Simplified architecture · Application components",
};

export function FeaturedProjects({ lang }: { lang: Locale }) {
  const t = (text: string) => translate(lang, text);

  return (
    <section id="work" className="featured-projects" aria-labelledby="work-title" tabIndex={-1}>
      <header className="work-heading">
        <p className="work-eyebrow">{t("Featured Projects")}<span aria-hidden="true" /></p>
        <h2 id="work-title">
          <span>{t("Systems in")}</span>{" "}<span className="work-heading-accent">{t("practice")}</span>
        </h2>
      </header>

      <div className="project-stack">
        <div className="project-progress" aria-hidden="true">
          <span className="project-progress-count">
            <span data-project-count>01</span>{" / "}{String(projectKeys.length).padStart(2, "0")}
          </span>
          <span className="project-progress-track"><span className="project-progress-fill" /></span>
        </div>

        <div className="project-deck">
          {projectKeys.map((key, index) => {
            const project = projects[key];
            const content = project[lang];
            const category = project.category === "fullstack" ? "Full Stack" : "Backend";
            const position = { "--project-index": index, "--project-following": projectKeys.length - index - 1 } as CSSProperties;

            return (
              <div className="project-slot" key={key} style={position}>
                <article id={`project-preview-${key}`} className="project-card" aria-labelledby={`project-title-${key}`} data-project={key}>
                  <div className="project-card-body">
                    <div className="project-copy">
                      <div className="project-title">
                        <p className="project-category">{category}</p>
                        <h3 id={`project-title-${key}`}>{project.title}</h3>
                      </div>
                      <p className="project-lead">{content.lead}</p>
                    </div>
                    <figure className="project-diagram">
                      <ArchitectureBlueprint id={key} nodes={diagramNodes(content.diagram)} hoverPulses={false} />
                      <figcaption>{t(previewCaptions[key] ?? "Simplified architecture")}</figcaption>
                    </figure>
                    <div className="project-details">
                      <ul className="project-tags" aria-label={t("Technology stack")}>
                        {project.tags.map(tag => <li key={tag}>{tag}</li>)}
                      </ul>
                      <div className="project-links">
                        <TrackedLink className="project-case-link" href={projectPath(lang, key)} analytics={{ name: "case_study_opened", params: { project_id: key, site_language: lang, section: "selected_work", link_location: "project_preview" } }}>
                          {t("Explore case study")} <span aria-hidden="true">➜</span>
                        </TrackedLink>
                        {project.repository && (
                          <TrackedLink href={project.repository} target="_blank" rel="noopener noreferrer" analytics={{ name: "github_clicked", params: { project_id: key, site_language: lang, section: "selected_work", link_location: "project_preview" } }}>
                            GitHub <span aria-hidden="true">➜</span>
                          </TrackedLink>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
          <div className="project-deck-end" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
