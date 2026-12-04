"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowRight } from "lucide-react";
import { projects, projectKeys, projectPath, translate, type Locale, type ProjectKey } from "@/lib/portfolio/content";
import { usePreferences } from "./preferences";

const diagramRoutes = {
  trunk: [{ path: "M300 0V24", to: 1 }],
  branches: [
    { path: "M300 0V24", to: 3 },
    { path: "M300 0V12H100V24", to: 2 },
    { path: "M300 0V12H500V24", to: 4 },
  ],
};

const previewCaptions: Partial<Record<ProjectKey, string>> = {
  p1grid: "Simplified architecture · Application components",
  carbon: "Simplified architecture",
};

function DiagramConnectors({ project, level }: { project: ProjectKey; level: keyof typeof diagramRoutes }) {
  const routes = diagramRoutes[level];
  const routeIds = routes.map((_, index) => `#diagram-${project}-${level}-${index}`);

  return (
    <svg className={`diagram-${level}`} viewBox="0 0 600 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        {routes.map(({ path }, index) => (
          <path key={path} id={routeIds[index].slice(1)} d={path} pathLength="100" />
        ))}
      </defs>
      {routeIds.map((route, index) => <use key={route} className="diagram-connector" href={route} data-to={routes[index].to} />)}
      <use className="diagram-pulse" href={routeIds[level === "trunk" ? 0 : 1]} />
      <g className="diagram-hover-pulses">
        {routeIds.map((route, index) => (
          <g key={route} className="diagram-hover-pulse" style={{ "--diagram-pulse-slot": level === "trunk" ? 0 : index + 1 } as CSSProperties}>
            <use className="diagram-hover-trail" href={route} />
            <use className="diagram-hover-trail-core" href={route} />
            <use className="diagram-hover-head" href={route} />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function ProjectExplorer({ lang }: { lang: Locale }) {
  const [selection, setSelection] = useState({ index: 0, changed: false });
  const selected = selection.index;
  const section = useRef<HTMLElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const { reduced } = usePreferences();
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

  useEffect(() => {
    const preview = section.current?.querySelector<HTMLDivElement>(`#project-preview-${projectKeys[selected]}`);
    if (!preview || reduced) return;

    const hover = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    let frame: number | null = null;
    let x = 0;
    let y = 0;

    const track = (event: PointerEvent) => {
      if (!hover.matches || event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      frame ??= window.requestAnimationFrame(() => {
        frame = null;
        const { left, top } = preview.getBoundingClientRect();
        preview.style.setProperty("--preview-pointer-x", `${x - left}px`);
        preview.style.setProperty("--preview-pointer-y", `${y - top}px`);
        preview.toggleAttribute("data-illuminated", true);
      });
    };

    const clear = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      preview.removeAttribute("data-illuminated");
    };

    preview.addEventListener("pointerenter", track, { passive: true });
    preview.addEventListener("pointermove", track, { passive: true });
    preview.addEventListener("pointerleave", clear);
    preview.addEventListener("pointercancel", clear);
    window.addEventListener("blur", clear);
    hover.addEventListener("change", clear);

    return () => {
      clear();
      preview.removeEventListener("pointerenter", track);
      preview.removeEventListener("pointermove", track);
      preview.removeEventListener("pointerleave", clear);
      preview.removeEventListener("pointercancel", clear);
      window.removeEventListener("blur", clear);
      hover.removeEventListener("change", clear);
    };
  }, [selected, reduced]);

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
         
      </header>
      <div
        className="explorer-layout"
        data-switching={selection.changed || undefined}
        style={{ "--selected": selected, "--project-count": projectKeys.length } as CSSProperties}
      >
        <div className="explorer-selection" aria-hidden="true" />
        <div className="explorer-canvas" aria-hidden="true" />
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
                  <ArrowRight className="explorer-index-arrow" size={13} strokeWidth={1.5} aria-hidden="true" focusable="false" />
                </button>
              </h3>
              <div id={`project-preview-${key}`} className={`explorer-preview${active ? " is-selected" : ""}`} role="region" aria-labelledby={`project-index-${key}`} inert={!active} aria-hidden={!active}>
                <figure className="explorer-diagram">
                  <div className="explorer-diagram-flow">
                    <DiagramConnectors project={key} level="trunk" />
                    <DiagramConnectors project={key} level="branches" />
                    {nodes.map((node, i) => <div key={i} className={`diagram-node diagram-node-${i}`}><strong>{node[0]}</strong><span>{node[1]}</span></div>)}
                  </div>
                  <figcaption>{t(previewCaptions[key] ?? "Simplified architecture")}</figcaption>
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
