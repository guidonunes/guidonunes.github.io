"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { trackAnalytics } from "@/lib/portfolio/analytics";
import { projects, projectKeys, projectPath, translate, type Locale, type ProjectKey } from "@/lib/portfolio/content";
import { ArchitectureBlueprint, diagramNodes } from "./architecture-blueprint";
import { usePreferences } from "./preferences";
import { TrackedLink } from "./tracked-link";

const previewCaptions: Partial<Record<ProjectKey, string>> = {
  p1grid: "Simplified architecture · Application components",
  carbon: "Simplified architecture",
};

function SelectionIndicator() {
  const reduced = useReducedMotion();
  if (reduced) return <span className="explorer-selection" aria-hidden="true" />;

  return (
    <motion.span
      className="explorer-selection"
      aria-hidden="true"
      layout="position"
      layoutId="project-selection"
      transition={{ layout: { type: "spring", stiffness: 430, damping: 42 } }}
    />
  );
}

export function ProjectExplorer({ lang }: { lang: Locale }) {
  const [selection, setSelection] = useState<{ index: number; previous: number | null }>({ index: 0, previous: null });
  const requestedIndex = useRef(selection.index);
  const selected = selection.index;
  const section = useRef<HTMLElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const { reduced } = usePreferences();
  const t = (text: string) => translate(lang, text);

  // Discard an interrupted transition instead of replaying it when motion is reenabled.
  if (reduced && selection.previous !== null) {
    setSelection({ index: selected, previous: null });
  }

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
    select(next, event.nativeEvent);
    buttons.current[next]?.focus();
  }

  function select(index: number, activation: Event) {
    // Successive activations can arrive before React renders the new selection.
    if (index === requestedIndex.current) return;
    requestedIndex.current = index;
    setSelection({ index, previous: reduced || index === selected ? null : selected });
    trackAnalytics({ name: "project_selected", params: { project_id: projectKeys[index], site_language: lang, section: "selected_work" } }, activation);
  }

  function finishSelection() {
    setSelection((current) => current === selection ? { index: selected, previous: null } : current);
  }

  return (
    <section id="work" className="project-explorer" ref={section} aria-labelledby="work-title" tabIndex={-1}>
      <header className="explorer-heading">
        <p className="explorer-eyebrow">{t("SELECTED WORK")}<span aria-hidden="true" /></p>
        <h2 id="work-title">
          <span>{t("Systems in")}</span>{" "}<span className="explorer-heading-accent">{t("practice")}</span>
        </h2>
      </header>
      <div className="explorer-layout" style={{ "--project-count": projectKeys.length } as CSSProperties}>
        <div className="explorer-canvas" aria-hidden="true" />
        <LayoutGroup id="project-explorer">
          {projectKeys.map((key, index) => {
            const project = projects[key];
            const active = selected === index;
            return (
              <h3 key={key} className="explorer-index-heading" style={{ "--row": index + 1 } as CSSProperties}>
                <button ref={(node) => { buttons.current[index] = node; }} id={`project-index-${key}`} className="explorer-index" type="button"
                  aria-expanded={active} aria-controls={`project-preview-${key}`} onClick={(event) => select(index, event.nativeEvent)} onKeyDown={(event) => navigate(event, index)}>
                  {active && (reduced ? <span className="explorer-selection" aria-hidden="true" /> : <SelectionIndicator />)}
                  <span className="explorer-number">{String(index + 1).padStart(2, "0")}</span>
                  <span><strong>{project.title}</strong><small>{project.category === "fullstack" ? "FULL STACK" : "BACKEND"}</small></span>
                </button>
              </h3>
            );
          })}
        </LayoutGroup>
        {projectKeys.map((key, index) => {
          const project = projects[key];
          const content = project[lang];
          const active = selected === index;
          const entering = active && selection.previous !== null && !reduced;
          const exiting = selection.previous === index && !reduced;
          const category = project.category === "fullstack" ? "FULL STACK" : "BACKEND";
          return (
            <div key={key} id={`project-preview-${key}`} className={`explorer-preview${active ? " is-selected" : ""}`}
              data-entering={entering || undefined} data-exiting={exiting || undefined}
              role="region" aria-labelledby={`project-index-${key}`} inert={!active} aria-hidden={!active}>
              <figure className="explorer-diagram">
                <ArchitectureBlueprint id={key} nodes={diagramNodes(content.diagram)} hoverPulses={false}
                  onSelectionPulseEnd={entering ? finishSelection : undefined}
                />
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
                  <TrackedLink className="explorer-case-link" href={projectPath(lang, key)} analytics={{ name: "case_study_opened", params: { project_id: key, site_language: lang, section: "selected_work", link_location: "project_preview" } }}>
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
          );
        })}
      </div>
    </section>
  );
}
