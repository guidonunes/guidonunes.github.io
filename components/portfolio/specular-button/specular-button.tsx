"use client";

import { useEffect, useRef, type ComponentProps, type CSSProperties } from "react";
import { usePreferences } from "../preferences";
import { TrackedLink } from "../tracked-link";
import type { mountSpecularLight } from "./specular-light";

const radius = 10;

export function SpecularButton({
  children,
  className,
  style,
  ...props
}: Omit<ComponentProps<typeof TrackedLink>, "ref">) {
  const anchorRef = useRef<HTMLAnchorElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reduced } = usePreferences();

  useEffect(() => {
    const anchor = anchorRef.current;
    const canvas = canvasRef.current;
    if (
      !anchor || !canvas || reduced || matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined" || typeof WebGL2RenderingContext === "undefined"
    ) return;

    let inView = false;
    let disposed = false;
    let loading = false;
    let failed = false;
    let mount: typeof mountSpecularLight | undefined;
    let light: ReturnType<typeof mountSpecularLight> = null;

    const fallback = () => {
      if (disposed) return;
      failed = true;
      light?.dispose();
      light = null;
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };

    const sync = () => {
      if (disposed || failed) return;
      const visible = inView && !document.hidden;
      if (light) {
        light.setVisible(visible);
        return;
      }
      if (!visible || loading) return;

      if (mount) {
        try {
          light = mount(anchor, canvas, radius, fallback);
          if (light) light.setVisible(true);
          else fallback();
        } catch {
          fallback();
        }
        return;
      }

      loading = true;
      import("./specular-light").then(({ mountSpecularLight }) => {
        if (disposed) return;
        loading = false;
        mount = mountSpecularLight;
        sync();
      }, fallback);
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(anchor);
    document.addEventListener("visibilitychange", sync);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      light?.dispose();
    };
  }, [reduced]);

  return (
    <TrackedLink
      {...props}
      ref={anchorRef}
      className={className ? `specular-button ${className}` : "specular-button"}
      style={{ ...style, "--sb-radius": `${radius}px` } as CSSProperties}
    >
      <canvas ref={canvasRef} className="specular-button__light" aria-hidden="true" />
      <span className="specular-button__label">{children}</span>
    </TrackedLink>
  );
}
