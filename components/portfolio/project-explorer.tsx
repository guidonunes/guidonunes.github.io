"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { projects, projectKeys, projectPath, translate, type Locale } from "@/lib/portfolio/content";

export function ProjectExplorer({ lang }: { lang: Locale }) {
  const [selection, setSelection] = useState({ index: 0, changed: false });
  const selected = selection.index;
  const section = useRef<HTMLElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const t = (text: string) => translate(lang, text);

  useEffect(() => {
    const node = section.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        node.dataset.entered = "true";
        observer.disconnect();
      }
    }, { threshold: 0.1 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowDown") next = (index + 1) % projectKeys.length;
    else if (event.key === "ArrowUp") next = (index + projectKeys.length - 1) % projectKeys.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = projectKeys.length - 1;
    else return;
    event.preventDefault();
    select(next);
    buttons.current[next]?.focus();
  }

  function select(index: number) {
    setSelection((current) => current.index === index ? current : { index, changed: true });
  }

  return (
    <section id="work" className="project-explorer" ref={section} aria-labelledby="work-title" tabIndex={-1}>
      <header className="explorer-heading">
        <p className="explorer-eyebrow">{t("SELECTED WORK")}<span aria-hidden="true" /></p>
        <h2 id="work-title">{t("Systems in practice.")}</h2>
        <p className="explorer-intro">{t("A selection of projects and the engineering decisions behind them.")}</p>
      </header>
      <div
        className="explorer-layout"
        data-switching={selection.changed || undefined}
        style={{ "--selected": selected, "--project-count": projectKeys.length } as CSSProperties}
      >
        <div className="explorer-selection" aria-hidden="true" />
        {projectKeys.map((key, index) => {
          const project = projects[key];
          const content = project[lang];
          const active = selected === index;
          const category = project.category === "fullstack" ? "FULL STACK" : "BACKEND";
          const diagram = content.diagram;
          const nodes = [diagram[0], diagram[1], ...(diagram[2] as string[][])] as string[][];
          return (
            <div key={key} className="explorer-item">
              <h3 className="explorer-index-heading" style={{ "--row": index + 1 } as CSSProperties}>
                <button ref={(node) => { buttons.current[index] = node; }} id={`project-index-${key}`} className="explorer-index" type="button"
                  aria-expanded={active} aria-controls={`project-preview-${key}`} onClick={() => select(index)} onKeyDown={(event) => navigate(event, index)}>
                  <span className="explorer-number">{String(index + 1).padStart(2, "0")}</span>
                  <span><strong>{project.title}</strong><small>{category}</small></span>
                </button>
              </h3>
              <div id={`project-preview-${key}`} className={`explorer-preview${active ? " is-selected" : ""}`} role="region" aria-labelledby={`project-index-${key}`} inert={!active} aria-hidden={!active}>
                <figure className="explorer-diagram">
                  <div className="explorer-diagram-flow">
                    <svg className="diagram-trunk" viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                      <path className="diagram-connector" pathLength="100" d="M300 0V24" />
                      <path className="diagram-pulse" pathLength="100" d="M300 0V24" />
                    </svg>
                    <svg className="diagram-branches" viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                      <path className="diagram-connector" pathLength="100" d="M300 0V24" />
                      <path className="diagram-connector" pathLength="100" d="M300 0V12H100V24" />
                      <path className="diagram-connector" pathLength="100" d="M300 0V12H500V24" />
                      <path className="diagram-pulse" pathLength="100" d="M300 0V12H100V24" />
                    </svg>
                    {nodes.map((node, i) => <div key={i} className={`diagram-node diagram-node-${i}`}><strong>{node[0]}</strong><span>{node[1]}</span></div>)}
                  </div>
                  <figcaption>{content.diagramNote}</figcaption>
                </figure>
                <div className="explorer-copy">
                  <div className="explorer-project-heading">
                    <p className="explorer-category">{category}</p>
                    <h3>{project.title}</h3>
                  </div>
                  <p className="explorer-lead">{content.lead}</p>
                  <ul className="explorer-tags" aria-label={t("Technology stack")}>{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
                  <div className="explorer-links">
                    <a className="explorer-case-link" href={projectPath(lang, key)}>{t("Explore case study")} <span aria-hidden="true">➜</span></a>
                    {project.repository && <a href={project.repository} target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">➜</span></a>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
