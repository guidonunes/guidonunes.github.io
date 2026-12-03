"use client";
import { useCallback, useEffect, useRef } from "react";
import {
  projects,
  projectKeys,
  projectPath,
  type Locale,
  type ProjectKey,
} from "@/lib/portfolio/content";
import { usePreferences } from "./preferences";
import { CopyLink } from "./copy-link";
import { Icon } from "./icons";

export function ProjectDialog({
  lang,
  projectKey,
  trigger,
  onClose,
}: {
  lang: Locale;
  projectKey: ProjectKey | null;
  trigger: HTMLElement | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const animations = useRef<Animation[]>([]);
  const closing = useRef(false);
  const { reduced } = usePreferences();

  const cancelAnimations = useCallback(() => {
    animations.current.forEach((a) => a.cancel());
    animations.current = [];
  }, []);

  useEffect(() => {
    if (!projectKey) return;
    const dialog = ref.current!;
    closing.current = false;
    dialog.classList.remove("dialog-closing");
    dialog.showModal();
    dialog.scrollTop = 0;
    document.body.classList.add("modal-open");
    dialog.querySelector<HTMLButtonElement>("#close-dialog")?.focus();
    return () => {
      closing.current = false;
      cancelAnimations();
      dialog.close();
      document.body.classList.remove("modal-open");
      trigger?.focus({ preventScroll: true });
    };
  }, [projectKey, trigger, cancelAnimations]);

  useEffect(() => {
    const dialog = ref.current!;
    if (!projectKey || reduced || !dialog.animate) return;
    animations.current.push(
      dialog.animate(
        [
          { transform: "translateY(14px)", opacity: 0 },
          { transform: "translateY(0)", opacity: 1 },
        ],
        { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      ),
    );
    return cancelAnimations;
  }, [projectKey, reduced, cancelAnimations]);

  const close = () => {
    const dialog = ref.current!;
    if (closing.current) return;
    cancelAnimations();
    if (reduced || !dialog.animate) {
      onClose();
      return;
    }
    closing.current = true;
    dialog.classList.add("dialog-closing");
    const animation = dialog.animate(
      [
        { transform: "translateY(0)", opacity: 1 },
        { transform: "translateY(10px)", opacity: 0 },
      ],
      { duration: 160, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
    );
    animations.current.push(animation);
    animation.finished
      .catch(() => {})
      .then(() => {
        if (closing.current && ref.current?.open) onClose();
      });
  };

  const project = projectKey ? projects[projectKey] : null;
  const content = project?.[lang];
  const issueNumber = projectKey
    ? `#0${projectKeys.indexOf(projectKey) + 1} // 2026`
    : "";

  return (
    <dialog
      ref={ref}
      id="project-dialog"
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          close();
      }}
    >
      {project && content && projectKey && (
        <>
          <div className="dialog-head">
            <div className="dialog-head-title">
              <span className="caption-box">{content.type}</span>
              <h2 id="dialog-title">{project.title}</h2>
            </div>
            <button
              type="button"
              id="close-dialog"
              className="ctrl-btn"
              aria-label={
                lang === "pt"
                  ? "Fechar detalhes do projeto"
                  : "Close project details"
              }
              onClick={close}
            >
              <Icon name="close" />
            </button>
          </div>

          <p className="dialog-intro">{content.lead}</p>

          <div className="dialog-meta-grid">
            <div className="dialog-meta-cell">
              <span className="meta-label">
                {lang === "pt" ? "Edição" : "Issue"}
              </span>
              <span className="meta-val mono">{issueNumber}</span>
            </div>
            <div className="dialog-meta-cell">
              <span className="meta-label">
                {lang === "pt" ? "Período" : "Period"}
              </span>
              <span className="meta-val">{content.period}</span>
            </div>
          </div>

          <div className="project-tags">
            {project.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>

          <div className="dialog-divider" />

          <h3>{lang === "pt" ? "O problema" : "The problem"}</h3>
          <p>{content.problem}</p>

          <h3>{lang === "pt" ? "Minha contribuição" : "My contribution"}</h3>
          <p>{content.role}</p>

          <h3>{lang === "pt" ? "O que foi entregue" : "What was delivered"}</h3>
          <ul>
            {content.outcomes.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>

          <div className="dialog-foot">
            <a className="button primary" href={projectPath(lang, projectKey)}>
              {lang === "pt"
                ? "Ler o estudo de caso completo ↗"
                : "Read the full case study ↗"}
            </a>
            <div id="dialog-share">
              <CopyLink
                lang={lang}
                path={projectPath(lang, projectKey)}
                compact
              />
            </div>
          </div>

          <p className="concept-note">
            {lang === "pt"
              ? "A capa do projeto é ilustrativa. As evidências estão no estudo completo."
              : "Project artwork is illustrative. Evidence is available in the full case study."}
          </p>
        </>
      )}
    </dialog>
  );
}
