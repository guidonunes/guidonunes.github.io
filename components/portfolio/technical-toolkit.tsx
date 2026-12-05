"use client";

import Image from "next/image";
import { ArrowUpRight, ChevronDown, Database, Monitor, Server, ShieldCheck, Workflow } from "lucide-react";
import { useEffect, useRef, type CSSProperties, type Ref } from "react";
import { projectPath, projects, translate, type Locale } from "@/lib/portfolio/content";
import { toolkitDomains, type Technology, type ToolkitDomain } from "@/lib/portfolio/toolkit";
import { usePreferences } from "./preferences";
import { TrackedLink } from "./tracked-link";

const domainIcons = {
  backend: Server,
  data: Database,
  delivery: Workflow,
  testing: ShieldCheck,
  client: Monitor,
};
const fineHover = "(any-hover: hover) and (any-pointer: fine)";

function positionEvidence(details: HTMLDetailsElement) {
  if (!details.open) return;
  const summary = details.querySelector("summary")!;
  const panel = details.querySelector<HTMLElement>(".toolkit-evidence-panel")!;
  const { left, top, bottom } = summary.getBoundingClientRect();
  const gutter = 16;
  const rightLimit = document.documentElement.clientWidth - panel.offsetWidth - gutter;
  const offset = Math.max(gutter, Math.min(left, rightLimit)) - left;

  panel.style.setProperty("--evidence-offset", `${offset}px`);
  details.toggleAttribute("data-evidence-above",
    bottom + panel.offsetHeight > window.innerHeight - gutter && top - panel.offsetHeight >= gutter);
}

function TechnologyLabel({ technology, lang }: { technology: Technology; lang: Locale }) {
  const { id, name, icon, projects: associations } = technology;
  const hoverTimer = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  const label = (
    <>
      {icon && (
        <span className="toolkit-logo" data-logo={icon} aria-hidden="true">
          <Image src={`/assets/toolkit/${icon}.svg`} alt="" width={18} height={18} unoptimized />
        </span>
      )}
      <span>{name}</span>
    </>
  );

  if (!associations) return <span className="toolkit-technology-label">{label}</span>;

  return (
    <details
      className="toolkit-evidence"
      name="toolkit-evidence"
      onToggle={(event) => {
        positionEvidence(event.currentTarget);
        if (!event.currentTarget.open) event.currentTarget.removeAttribute("data-preview");
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onPointerEnter={(event) => {
        const details = event.currentTarget;
        if (details.open || event.pointerType !== "mouse" || !window.matchMedia(fineHover).matches) return;

        hoverTimer.current = window.setTimeout(() => {
          // Keep a disclosure that was opened by activation available until dismissed.
          const active = details.closest(".technical-toolkit")?.querySelector(".toolkit-evidence[open]");
          if (active && (!active.hasAttribute("data-preview") || active.contains(document.activeElement))) return;

          details.setAttribute("data-preview", "");
          details.open = true;
          positionEvidence(details);
        }, 140);
      }}
      onPointerLeave={(event) => {
        window.clearTimeout(hoverTimer.current);
        const details = event.currentTarget;
        if (details.hasAttribute("data-preview") && !details.contains(document.activeElement)) details.open = false;
      }}
    >
      <summary
        className="toolkit-technology-label"
        onClick={(event) => {
          window.clearTimeout(hoverTimer.current);
          const details = event.currentTarget.parentElement!;
          if (details.hasAttribute("data-preview")) {
            event.preventDefault();
            details.removeAttribute("data-preview");
          }
        }}
      >
        {label}
        <ChevronDown className="toolkit-evidence-indicator" size={11} aria-hidden="true" />
      </summary>
      <div className="toolkit-evidence-panel">
        <div className="toolkit-evidence-surface">
          <p>{translate(lang, "Applied in")}</p>
          <ul>
            {associations.map((key) => (
              <li key={key}>
                <TrackedLink
                  href={projectPath(lang, key)}
                  analytics={[
                    { name: "case_study_opened", params: { project_id: key, site_language: lang, section: "technical_toolkit", link_location: "technology_association" } },
                    { name: "technology_project_clicked", params: { project_id: key, site_language: lang, section: "technical_toolkit", link_location: "technology_association", technology_id: id } },
                  ]}
                >
                  {projects[key].title}<ArrowUpRight size={13} aria-hidden="true" />
                </TrackedLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}

function EngineeringDomain({ domain, lang, order = 0, panelRef }: {
  domain: ToolkitDomain;
  lang: Locale;
  order?: number;
  panelRef?: Ref<HTMLElement>;
}) {
  const { id, title, technologies } = domain;
  const primary = id === "backend";
  const Icon = domainIcons[id];

  return (
    <article
      className={`toolkit-domain ${primary ? "toolkit-primary" : "toolkit-supporting"}`}
      aria-labelledby={`toolkit-${id}`}
      ref={panelRef}
      data-toolkit-reveal
      style={primary ? undefined : { "--domain-order": order } as CSSProperties}
    >
      <div className="toolkit-domain-heading">
        <h3 id={`toolkit-${id}`}><Icon size={primary ? 23 : 19} strokeWidth={1.65} aria-hidden="true" />{translate(lang, title)}</h3>
      </div>
      <ul className="toolkit-technologies" role="list">
        {technologies.map((technology, index) => (
          <li
            key={technology.name}
            data-emphasis={technology.emphasis}
            style={primary ? { "--technology-order": index } as CSSProperties : undefined}
          >
            <TechnologyLabel technology={technology} lang={lang} />
          </li>
        ))}
      </ul>
    </article>
  );
}

export function TechnicalToolkit({ lang }: { lang: Locale }) {
  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLElement>(null);
  const { reduced } = usePreferences();
  const [backend, ...supporting] = toolkitDomains;
  const t = (value: string) => translate(lang, value);

  useEffect(() => {
    const targets = section.current?.querySelectorAll<HTMLElement>("[data-toolkit-reveal]");
    if (!targets || !("IntersectionObserver" in window)) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        (target as HTMLElement).dataset.entered = media.matches ? "still" : "motion";
        observer.unobserve(target);
      }
    }, { threshold: 0.1 });
    const settle = () => {
      if (!media.matches) return;
      for (const target of targets) {
        if (target.dataset.entered) target.dataset.entered = "still";
      }
    };

    for (const target of targets) {
      if (!target.dataset.entered) observer.observe(target);
    }
    media.addEventListener("change", settle);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", settle);
    };
  }, []);

  useEffect(() => {
    const node = panel.current;
    if (!node || reduced) return;

    const hover = window.matchMedia(`${fineHover} and (min-width: 641px)`);
    const listeners = new AbortController();
    const { signal } = listeners;
    let frame: number | null = null;
    let x = 0;
    let y = 0;

    const track = (event: PointerEvent) => {
      if (!hover.matches || event.pointerType === "touch") return;
      x = event.clientX;
      y = event.clientY;
      frame ??= window.requestAnimationFrame(() => {
        frame = null;
        const { left, top } = node.getBoundingClientRect();
        node.style.setProperty("--toolkit-pointer-x", `${x - left}px`);
        node.style.setProperty("--toolkit-pointer-y", `${y - top}px`);
        node.setAttribute("data-illuminated", "");
      });
    };
    const clear = () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
      node.removeAttribute("data-illuminated");
    };

    node.addEventListener("pointerenter", track, { signal, passive: true });
    node.addEventListener("pointermove", track, { signal, passive: true });
    node.addEventListener("pointerleave", clear, { signal });
    node.addEventListener("pointercancel", clear, { signal });
    hover.addEventListener("change", clear, { signal });
    window.addEventListener("blur", clear, { signal });
    return () => {
      listeners.abort();
      clear();
    };
  }, [reduced]);

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    const openEvidence = () => section.current?.querySelector<HTMLDetailsElement>(".toolkit-evidence[open]");

    document.addEventListener("pointerdown", (event) => {
      const details = openEvidence();
      if (details && !details.contains(event.target as Node)) details.open = false;
    }, { signal });
    document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.key !== "Escape") return;
      const details = openEvidence();
      if (!details) return;

      if (details.contains(document.activeElement)) details.querySelector("summary")?.focus({ preventScroll: true });
      details.open = false;
    }, { signal });
    window.addEventListener("resize", () => {
      const details = openEvidence();
      if (details) positionEvidence(details);
    }, { signal });

    return () => listeners.abort();
  }, []);

  return (
    <section id="toolkit" className="technical-toolkit" ref={section} aria-labelledby="toolkit-title" tabIndex={-1}>
      <header className="toolkit-heading" data-toolkit-reveal>
        <p className="toolkit-eyebrow">{t("TECHNICAL TOOLKIT")}<span aria-hidden="true" /></p>
        <h2 id="toolkit-title">
          <span>{t("Tools with")}</span>{" "}<span className="toolkit-heading-accent">{t("purpose")}</span>
        </h2>
      </header>
      <EngineeringDomain domain={backend} lang={lang} panelRef={panel} />
      <div className="toolkit-domains">
        {supporting.map((domain, index) => <EngineeringDomain key={domain.id} domain={domain} lang={lang} order={index} />)}
      </div>
    </section>
  );
}
