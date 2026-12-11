"use client";

import { useEffect, useRef, type RefObject } from "react";
import { mountLanyard } from "./scene";

function loadTexture(src: string) {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

export default function AboutLanyard({ photo, label }: {
  photo: RefObject<HTMLImageElement | null>;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const poster = photo.current;
    if (!canvas || !poster) return;

    let inView = false;
    let stopped = false;
    let loading = false;
    let textures: [HTMLImageElement, HTMLImageElement, HTMLImageElement] | undefined;
    let scene: ReturnType<typeof mountLanyard> | undefined;

    const stop = () => {
      if (stopped) return;
      stopped = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      scene?.dispose();
    };

    function syncPlayback() {
      if (stopped || !canvas || !poster) return;
      const active = inView && !document.hidden;
      if (!scene && !document.hidden) {
        if (textures && active) {
          try {
            scene = mountLanyard(canvas, ...textures, stop);
          } catch {
            stop();
          }
        } else if (!loading) {
          loading = true;
          const posterSrc = poster.currentSrc || poster.src;
          const portrait = window.devicePixelRatio >= 1.5
            ? loadTexture("/assets/about-1071.webp").catch(() => loadTexture(posterSrc))
            : loadTexture(posterSrc);
          Promise.all([
            portrait,
            loadTexture("/eagle-logo.webp"),
            loadTexture("/assets/about-studio.png"),
          ]).then((images) => {
            if (stopped) return;
            textures = images;
            syncPlayback();
          }, stop);
        }
      }
      scene?.setActive(active);
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio > 0;
      syncPlayback();
    }, { threshold: 0.01 });
    observer.observe(canvas);
    document.addEventListener("visibilitychange", syncPlayback);
    syncPlayback();

    return stop;
  }, [photo]);

  return (
    <div className="about-lanyard">
      <canvas ref={canvasRef} tabIndex={0} role="button" aria-label={label} aria-pressed="false" />
    </div>
  );
}
