"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { usePreferences } from "./preferences";

type PipelineNode = {
  id: string;
  title: string;
  subtitle?: string;
  icon: ReactNode;
};

type PipelineProps = {
  nodes: readonly PipelineNode[];
  label: string;
  completionLabel: string;
  className?: string;
  executionMs?: number;
  connectionMs?: number;
  orientation?: "auto" | "horizontal" | "vertical";
  accent?: string;
  completion?: string;
  trigger?: "in-view" | "on-mount";
  loop?: boolean;
  paused?: boolean;
};

const settleEase = "cubic-bezier(.22, 1, .36, 1)";
const entryThreshold = .4;

function animatePipeline(list: HTMLOListElement, executionMs: number, connectionMs: number, loop: boolean) {
  const nodes = [...list.children];
  const step = executionMs + connectionMs;
  const duration = (nodes.length - 1) * step + executionMs + (loop ? 1100 : 0);
  const options = { duration, fill: "both", iterations: loop ? Infinity : 1 } as const;
  const animations: Animation[] = [];
  const at = (time: number, frame: Keyframe): Keyframe => ({ ...frame, offset: time / duration });

  const animate = (target: Element | null, frames: Keyframe[]) => {
    if (!target) return;
    const first = frames[0];
    const last = frames[frames.length - 1];
    if (first.offset !== 0) frames.unshift({ ...first, offset: 0 });
    if (last.offset !== 1) frames.push({ ...last, offset: 1 });
    animations.push(target.animate(frames, options));
  };

  try {
    nodes.forEach((node, index) => {
      const start = index * step;
      const end = start + executionMs;
      const checkedAt = start + executionMs * .55;
      const final = index === nodes.length - 1;

      animate(node.querySelector(".pipeline-border"), [
        at(start, { opacity: 0, easing: settleEase }),
        at(start + executionMs * .34, { opacity: .78 }),
        at(checkedAt, { opacity: .78, easing: settleEase }),
        at(end, { opacity: final ? .42 : 0 }),
      ]);
      animate(node.querySelector(".pipeline-content"), [
        at(start, { opacity: .76, easing: settleEase }),
        at(checkedAt, { opacity: 1 }),
      ]);
      animate(node.querySelector(".pipeline-check"), [
        at(checkedAt, { visibility: "hidden", opacity: 0, transform: "scale(.62)" }),
        at(checkedAt, { visibility: "visible", opacity: 0, transform: "scale(.62)", easing: settleEase }),
        at(end, { visibility: "visible", opacity: 1, transform: "scale(1)" }),
      ]);

      if (!final) {
        const arrival = end + connectionMs;
        animate(node.querySelector(".pipeline-track"), [
          at(end, { opacity: .76, easing: settleEase }),
          at(arrival, { opacity: .9 }),
        ]);
        animate(node.querySelector(".pipeline-joint-pulse"), [
          at(end, { opacity: 0, transform: "scale(.82)", easing: settleEase }),
          at(end + connectionMs * .28, { opacity: .65, transform: "scale(1)", easing: settleEase }),
          at(arrival, { opacity: 0, transform: "scale(1.28)" }),
        ]);
      }
    });
  } catch (error) {
    animations.forEach((animation) => animation.cancel());
    throw error;
  }
  return animations;
}

function PipelineConnection() {
  return (
    <svg className="pipeline-connection" viewBox="0 0 20 10" aria-hidden="true">
      <path className="pipeline-track" d="M0 5h20" />
      <circle className="pipeline-joint" cx="10" cy="5" r="2.8" />
      <circle className="pipeline-joint-pulse" cx="10" cy="5" r="3.5" />
    </svg>
  );
}

export function ExecutionPipeline({
  nodes,
  label,
  completionLabel,
  className,
  executionMs = 620,
  connectionMs = 520,
  orientation = "auto",
  accent,
  completion,
  trigger = "in-view",
  loop = false,
  paused = false,
}: PipelineProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const playback = useRef<{ paused: boolean; update?: () => void }>({ paused });
  const played = useRef(false);
  const nodeIds = nodes.map((node) => node.id).join("\0");
  const { reduced } = usePreferences();

  useEffect(() => {
    playback.current.paused = paused;
    playback.current.update?.();
  }, [paused]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !nodeIds) return;
    if (reduced || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      played.current = true;
      list.removeAttribute("data-pipeline-pending");
      return;
    }
    if (played.current || typeof IntersectionObserver === "undefined" || !list.animate) {
      list.removeAttribute("data-pipeline-pending");
      return;
    }

    const control = playback.current;
    let inView = false;
    let entered = false;
    let running = false;
    let animations: Animation[] = [];
    list.setAttribute("data-pipeline-pending", "");

    const settle = () => {
      played.current = true;
      list.removeAttribute("data-pipeline-pending");
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      animations.forEach((animation) => animation.cancel());
      animations = [];
    };

    const sync = () => {
      const active = inView && !document.hidden && !control.paused;
      if (!entered || running === active || played.current) return;
      running = active;

      if (active && animations.length === 0) {
        try {
          animations = animatePipeline(list, Math.max(1, executionMs), Math.max(1, connectionMs), loop);
          if (!loop) animations[0].onfinish = settle;
        } catch {
          settle();
        }
      } else {
        animations.forEach((animation) => active ? animation.play() : animation.pause());
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio > 0;
      entered ||= inView && (trigger === "on-mount" || entry.intersectionRatio >= entryThreshold);
      sync();
    }, { threshold: [0, entryThreshold] });

    control.update = sync;
    observer.observe(list);
    document.addEventListener("visibilitychange", sync);
    return () => {
      control.update = undefined;
      document.removeEventListener("visibilitychange", sync);
      observer.disconnect();
      list.removeAttribute("data-pipeline-pending");
      animations.forEach((animation) => animation.cancel());
    };
  }, [nodeIds, executionMs, connectionMs, loop, reduced, trigger]);

  return (
    <div
      className={className ? `execution-pipeline ${className}` : "execution-pipeline"}
      data-orientation={orientation}
      style={{ "--pipeline-accent": accent, "--pipeline-completion": completion } as CSSProperties}
    >
      <ol ref={listRef} className="pipeline-steps" role="list" aria-label={label} data-pipeline-pending="">
        {nodes.map((node, index) => (
          <li key={node.id} className="pipeline-node" data-node={node.id}>
            <span className="pipeline-border" aria-hidden="true" />
            <div className="pipeline-content">
              <span className="pipeline-icon">
                <span className="pipeline-glyph" aria-hidden="true">{node.icon}</span>
                <span className="pipeline-check" role="img" aria-label={completionLabel}>
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path d="m3.2 6 1.8 1.8 3.8-3.8" />
                  </svg>
                </span>
              </span>
              <div className="pipeline-copy">
                <p className="pipeline-title">{node.title}</p>
                {node.subtitle && <p className="pipeline-subtitle">{node.subtitle}</p>}
              </div>
            </div>
            {index < nodes.length - 1 && <PipelineConnection />}
          </li>
        ))}
      </ol>
    </div>
  );
}
