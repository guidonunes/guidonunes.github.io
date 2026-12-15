"use client";

import Image from "next/image";
import { ArrowUpRight, Server, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type Ref } from "react";
import { projectPath, projects, translate, type Locale } from "@/lib/portfolio/content";
import { backendTechnologies } from "@/lib/portfolio/toolkit";
import { LogoLoop } from "./logo-loop/logo-loop";
import { usePreferences } from "./preferences";
import { TrackedLink } from "./tracked-link";

const evidenceGutter = 12;

function positionEvidence(panel: HTMLElement, anchor: HTMLElement) {
  const { left, width, top, bottom } = anchor.getBoundingClientRect();
  const viewport = window.visualViewport;
  const availableWidth = (viewport?.width ?? document.documentElement.clientWidth) - evidenceGutter * 2;
  const availableHeight = (viewport?.height ?? window.innerHeight) - evidenceGutter * 2;
  panel.style.maxInlineSize = `${availableWidth}px`;
  panel.style.maxBlockSize = `${availableHeight}px`;

  const { offsetWidth, offsetHeight } = panel;
  const minX = (viewport?.offsetLeft ?? 0) + evidenceGutter;
  const minY = (viewport?.offsetTop ?? 0) + evidenceGutter;
  const maxX = minX + availableWidth - offsetWidth;
  const maxY = minY + availableHeight - offsetHeight;
  const above = top - offsetHeight - 6;
  const below = bottom + 6;

  panel.style.left = `${Math.max(minX, Math.min(maxX, left + (width - offsetWidth) / 2))}px`;
  panel.style.top = `${Math.max(minY, Math.min(maxY, below > maxY && above >= minY ? above : below))}px`;
}

export function TechnologySpotlight({ lang, panelRef, paused }: {
  lang: Locale;
  panelRef: Ref<HTMLElement>;
  paused: boolean;
}) {
  const { reduced } = usePreferences();
  const dialogId = useId();
  const t = (value: string) => translate(lang, value);
  const [selected, setSelected] = useState<{ index: number; anchor: HTMLButtonElement } | null>(null);
  const popup = useRef<HTMLDivElement>(null);
  const technology = selected ? backendTechnologies[selected.index] : null;
  const logos = backendTechnologies.map(({ id, name, icon }) => ({
    id,
    title: name,
    visual: <Image src={`/assets/toolkit/${icon}.svg`} alt="" width={44} height={44} unoptimized draggable={false} />,
  }));

  useEffect(() => {
    if (!selected || !popup.current) return;
    const panel = popup.current;
    const { anchor } = selected;
    const listeners = new AbortController();
    const { signal } = listeners;
    let frame = 0;

    const place = () => positionEvidence(panel, anchor);
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const bounds = anchor.getBoundingClientRect();
        if (bounds.bottom < 0 || bounds.top > window.innerHeight) setSelected(null);
        else place();
      });
    };
    const dismiss = (restoreFocus: boolean) => {
      setSelected(null);
      if (restoreFocus) anchor.focus({ preventScroll: true });
    };

    panel.showPopover?.();
    place();
    panel.focus({ preventScroll: true });
    document.addEventListener("pointerdown", (event) => {
      const target = event.target as Node;
      if (!panel.contains(target) && !anchor.contains(target)) dismiss(false);
    }, { signal });
    document.addEventListener("focusin", (event) => {
      if (!panel.contains(event.target as Node) && event.target !== anchor) dismiss(false);
    }, { signal });
    document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.key !== "Escape") return;
      event.preventDefault();
      dismiss(true);
    }, { signal });
    window.addEventListener("scroll", schedule, { signal, passive: true });
    window.addEventListener("resize", schedule, { signal });
    window.visualViewport?.addEventListener("resize", schedule, { signal });
    window.visualViewport?.addEventListener("scroll", schedule, { signal });

    return () => {
      listeners.abort();
      window.cancelAnimationFrame(frame);
      panel.hidePopover?.();
    };
  }, [selected]);

  return (
    <article className="toolkit-domain toolkit-primary" aria-labelledby="toolkit-backend" ref={panelRef}>
      <LogoLoop
        logos={logos}
        heading={<h3 id="toolkit-backend"><Server size={23} strokeWidth={1.65} aria-hidden="true" />{t("Backend Engineering")}</h3>}
        labels={{
          region: t("Backend technologies"),
          previous: t("Previous technology"),
          next: t("Next technology"),
          pause: t("Pause technology spotlight"),
          resume: t("Resume technology spotlight"),
        }}
        paused={paused}
        reduced={reduced}
        dialogId={dialogId}
        expanded={selected?.index ?? null}
        onSelect={(index, anchor) => setSelected(selected?.index === index ? null : { index, anchor })}
      />
      <div
        id={dialogId}
        ref={popup}
        popover="manual"
        hidden={!technology}
        className="toolkit-evidence-panel"
        role="dialog"
        aria-labelledby={technology ? `${dialogId}-title` : undefined}
        tabIndex={-1}
      >
        {technology && (
          <div className="toolkit-evidence-surface">
            <div className="toolkit-evidence-heading">
              <h4 id={`${dialogId}-title`}>{technology.name}</h4>
              <button type="button" className="toolkit-spotlight-control" aria-label={t("Close technology details")} onClick={() => {
                setSelected(null);
                selected?.anchor.focus({ preventScroll: true });
              }}><X size={17} aria-hidden="true" /></button>
            </div>
            {technology.description && <p className="toolkit-evidence-description">{t(technology.description)}</p>}
            <p className="toolkit-evidence-applied">{t("Applied in")}</p>
            <ul>
              {technology.projects.map((key) => (
                <li key={key}>
                  <TrackedLink
                    href={projectPath(lang, key)}
                    analytics={[
                      { name: "case_study_opened", params: { project_id: key, site_language: lang, section: "technical_toolkit", link_location: "technology_association" } },
                      { name: "technology_project_clicked", params: { project_id: key, site_language: lang, section: "technical_toolkit", link_location: "technology_association", technology_id: technology.id } },
                    ]}
                  >
                    {projects[key].title}<ArrowUpRight size={13} aria-hidden="true" />
                  </TrackedLink>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </article>
  );
}
