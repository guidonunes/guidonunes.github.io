"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";
import { usePreferences } from "./preferences";

export function CaseFigureViewer({ title, expand, closeLabel, children }: {
  title: string;
  expand: string;
  closeLabel: string;
  children: ReactNode;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const closing = useRef<Animation | null>(null);
  const { reduced } = usePreferences();

  useEffect(() => () => { closing.current?.cancel(); }, []);

  function close() {
    const panel = dialog.current;
    if (!panel?.open || closing.current) return;
    if (reduced || !panel.animate) {
      panel.close();
      return;
    }
    const { opacity, transform } = getComputedStyle(panel);
    panel.dataset.closing = "";
    const animation = panel.animate(
      [{ opacity, transform }, { opacity: 0, transform: "scale(.985)" }],
      { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
    );
    closing.current = animation;
    animation.finished.then(() => {
      panel.close();
      animation.cancel();
    }, () => {});
  }

  return (
    <>
      <button
        className="case-figure-expand"
        type="button"
        ref={trigger}
        aria-label={`${expand}: ${title}`}
        aria-haspopup="dialog"
        title={expand}
        onClick={() => {
          dialog.current?.showModal();
          closeButton.current?.focus({ preventScroll: true });
        }}
      >
        <Maximize2 size={16} aria-hidden="true" />
        <span>{expand}</span>
      </button>
      <dialog
        ref={dialog}
        className="case-viewer"
        aria-labelledby={titleId}
        onClose={() => {
          closing.current = null;
          delete dialog.current?.dataset.closing;
          trigger.current?.focus({ preventScroll: true });
        }}
        onCancel={(event) => { event.preventDefault(); close(); }}
        onClick={(event) => { if (event.currentTarget === event.target) close(); }}
      >
        <div className="case-viewer-panel">
          <header className="case-viewer-heading">
            <h2 id={titleId}>{title}</h2>
            <button type="button" ref={closeButton} onClick={close} aria-label={closeLabel}>
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          {children}
        </div>
      </dialog>
    </>
  );
}
