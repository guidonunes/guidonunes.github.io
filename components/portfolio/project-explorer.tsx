"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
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

const accordionQuery = "(max-width: 820px)";
const accordionDuration = 0.4;
const accordionTransition = {
  height: { duration: accordionDuration, ease: [0.22, 1, 0.36, 1] as const },
  opacity: { duration: 0.24, ease: "easeOut" as const },
};

function subscribeAccordion(onChange: () => void) {
  const media = window.matchMedia(accordionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const getAccordionSnapshot = () => window.matchMedia(accordionQuery).matches;
const getServerAccordionSnapshot = () => false;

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
  const [selection, setSelection] = useState({ index: 0, collapsed: false, previous: null as number | null, entering: false });
  const requested = useRef({ index: selection.index, collapsed: selection.collapsed });
  const accordion = useSyncExternalStore(subscribeAccordion, getAccordionSnapshot, getServerAccordionSnapshot);
  const selected = accordion && selection.collapsed ? null : selection.index;
  const headerToReveal = useRef<number | null>(null);
  const section = useRef<HTMLElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const { reduced } = usePreferences();
  const t = (text: string) => translate(lang, text);

  // Discard an interrupted transition instead of replaying it when motion is reenabled.
  if (reduced && (selection.entering || selection.previous !== null)) {
    setSelection({ ...selection, entering: false, previous: null });
  }

  useLayoutEffect(() => {
    if (!accordion || selected === null || headerToReveal.current !== selected) return;
    headerToReveal.current = null;
    const button = buttons.current[selected];
    const siteHeader = document.querySelector(".site-header");
    if (!button) return;

    const keepVisible = () => {
      const top = (siteHeader?.getBoundingClientRect().bottom ?? 0) + 8;
      const bottom = window.innerHeight - 8;
      const bounds = button.getBoundingClientRect();
      const offset = bounds.top < top ? bounds.top - top : Math.max(0, bounds.bottom - bottom);
      if (Math.abs(offset) > 1) window.scrollBy({ top: offset, behavior: "instant" });
    };

    keepVisible();
    if (reduced || typeof ResizeObserver === "undefined") return;

    // Expansion and collapse can offset each other, so observe the individual panels.
    const observer = new ResizeObserver(keepVisible);
    section.current?.querySelectorAll(".explorer-accordion-panel").forEach((panel) => observer.observe(panel));
    const controller = new AbortController();
    const stop = () => {
      observer.disconnect();
      controller.abort();
      window.clearTimeout(timeout);
    };
    const timeout = window.setTimeout(stop, accordionDuration * 1000 + 100);
    window.addEventListener("wheel", stop, { passive: true, signal: controller.signal });
    window.addEventListener("touchmove", stop, { passive: true, signal: controller.signal });
    return stop;
  }, [accordion, reduced, selected]);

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
    if (selected === null || reduced) return;
    const preview = section.current?.querySelector<HTMLDivElement>(`#project-preview-${projectKeys[selected]}`);
    if (!preview) return;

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
    const changed = select(next, event.nativeEvent);
    buttons.current[next]?.focus({ preventScroll: accordion && changed });
  }

  function select(index: number, activation: Event, toggle = false) {
    // Successive activations can arrive before React renders the new selection.
    const same = requested.current.index === index && (!accordion || !requested.current.collapsed);
    if (same && !(accordion && toggle)) return false;

    const collapsed = same;
    const next = collapsed ? null : index;
    const animate = !reduced && next !== selected;
    requested.current = { index, collapsed };
    headerToReveal.current = accordion ? next : null;
    setSelection({ index, collapsed, previous: animate ? selected : null, entering: animate && !collapsed });
    if (!collapsed) {
      trackAnalytics({ name: "project_selected", params: { project_id: projectKeys[index], site_language: lang, section: "selected_work" } }, activation);
    }
    return true;
  }

  function finishSelection() {
    setSelection((current) => current === selection ? { ...current, entering: false, previous: null } : current);
  }

  const projectsByRow = projectKeys.map((key, index) => {
    const project = projects[key];
    const content = project[lang];
    const active = selected === index;
    const entering = active && selection.entering && !reduced;
    const exiting = !active && selection.previous === index && !reduced;
    const category = project.category === "fullstack" ? "FULL STACK" : "BACKEND";
    const row = { "--row": index + 1 } as CSSProperties;
    const panelState = { height: active ? "auto" : 0, opacity: active ? 1 : 0 };

    return {
      heading: (
        <h3 key={`${key}-heading`} className="explorer-index-heading" style={row}>
          <button ref={(node) => { buttons.current[index] = node; }} id={`project-index-${key}`} className="explorer-index" type="button"
            aria-expanded={active} aria-controls={`project-preview-${key}`} onClick={(event) => select(index, event.nativeEvent, true)} onKeyDown={(event) => navigate(event, index)}>
            {active && (accordion || reduced ? <span className="explorer-selection" aria-hidden="true" /> : <SelectionIndicator />)}
            <span className="explorer-number">{String(index + 1).padStart(2, "0")}</span>
            <span><strong>{project.title}</strong><small>{category}</small></span>
            <span className="explorer-disclosure" aria-hidden="true" />
          </button>
        </h3>
      ),
      panel: (
        <motion.div
          key={`${key}-panel`}
          className="explorer-accordion-panel"
          style={row}
          data-expanded={active || undefined}
          initial={panelState}
          animate={accordion ? panelState : undefined}
          transition={reduced || (!selection.entering && selection.previous === null) ? { duration: 0 } : accordionTransition}
          onAnimationComplete={accordion && exiting && !selection.entering ? finishSelection : undefined}
        >
          <div id={`project-preview-${key}`} className={`explorer-preview${active ? " is-selected" : ""}`}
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
        </motion.div>
      ),
    };
  });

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
          {accordion
            ? projectsByRow.flatMap(({ heading, panel }) => [heading, panel])
            : [...projectsByRow.map(({ heading }) => heading), ...projectsByRow.map(({ panel }) => panel)]}
        </LayoutGroup>
      </div>
    </section>
  );
}
