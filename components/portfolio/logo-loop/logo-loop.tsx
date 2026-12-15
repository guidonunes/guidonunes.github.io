"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createSpotlight, spotlight } from "./spotlight";

// React Bits Logo Loop by David Haz, adapted to the horizontal Spotlight preset. See LICENSE.md.
export function LogoLoop({ logos, heading, labels, paused, reduced, dialogId, expanded, onSelect }: {
  logos: readonly { id: string; title: string; visual: ReactNode }[];
  heading: ReactNode;
  labels: { region: string; previous: string; next: string; pause: string; resume: string };
  paused: boolean;
  reduced: boolean;
  dialogId: string;
  expanded: number | null;
  onSelect: (index: number, anchor: HTMLButtonElement) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const engine = useRef<ReturnType<typeof createSpotlight>>(null);
  const [active, setActive] = useState(0);
  const [manualPause, setManualPause] = useState(false);
  const [announce, setAnnounce] = useState(false);
  const pauseLabel = manualPause ? labels.resume : labels.pause;

  useEffect(() => {
    const loop = createSpotlight(root.current!, rail.current!, setActive);
    engine.current = loop;
    return () => {
      loop.destroy();
      engine.current = null;
    };
  }, []);

  useEffect(() => {
    engine.current?.update({ paused: paused || manualPause, reduced, held: expanded !== null });
  }, [paused, manualPause, reduced, expanded]);

  return (
    <div
      className="toolkit-spotlight"
      ref={root}
      style={{ "--spotlight-dim": 1 - spotlight.muted * 0.6 } as CSSProperties}
      onFocusCapture={(event) => setAnnounce(event.target.matches(":focus-visible"))}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setAnnounce(false);
      }}
    >
      <div className="toolkit-domain-heading">
        {heading}
        <button
          type="button"
          className="toolkit-spotlight-control"
          hidden={paused || reduced}
          aria-label={pauseLabel}
          title={pauseLabel}
          onClick={() => setManualPause((value) => !value)}
        >
          {manualPause ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
      </div>
      <div className="logoloop logoloop--horizontal" role="region" aria-label={labels.region}>
        <ul className="logoloop__list" ref={rail} role="list">
          {logos.map(({ id, title, visual }, index) => (
            <li
              className="logoloop__item"
              key={id}
              data-active={active === index ? "" : undefined}
              style={{ "--spotlight-slot": index > logos.length / 2 ? index - logos.length : index } as CSSProperties}
            >
              <button
                type="button"
                className="logoloop__content"
                tabIndex={active === index ? 0 : -1}
                aria-label={title}
                aria-controls={dialogId}
                aria-expanded={expanded === index}
                aria-haspopup="dialog"
                aria-keyshortcuts="ArrowLeft ArrowRight"
                onClick={(event) => onSelect(index, event.currentTarget)}
                onKeyDown={(event) => {
                  const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
                  if (!direction || event.altKey || event.ctrlKey || event.metaKey) return;
                  event.preventDefault();
                  engine.current?.step(direction, true);
                }}
              >
                <span className="logoloop__node" aria-hidden="true">{visual}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="toolkit-spotlight-caption">
          <button type="button" className="toolkit-spotlight-control" aria-label={labels.previous} onClick={() => engine.current?.step(-1)}>
            <ChevronLeft size={17} aria-hidden="true" />
          </button>
          <span className="logoloop__tip" aria-live={announce ? "polite" : "off"} aria-atomic="true">{logos[active].title}</span>
          <button type="button" className="toolkit-spotlight-control" aria-label={labels.next} onClick={() => engine.current?.step(1)}>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
