"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { translate, type Locale } from "@/lib/portfolio/content";
import { usePreferences } from "./preferences";

const Lanyard = dynamic(() => import("./lanyard/about-lanyard").catch(() => () => null), { ssr: false });

function supportsLanyard() {
  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };

  return (
    typeof WebGL2RenderingContext !== "undefined" &&
    typeof IntersectionObserver !== "undefined" &&
    typeof ResizeObserver !== "undefined" &&
    !device.connection?.saveData &&
    (device.deviceMemory ?? Infinity) > 2 &&
    (device.hardwareConcurrency || Infinity) > 2
  );
}

export function AboutPortrait({ lang }: { lang: Locale }) {
  const media = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);
  const [requested, setRequested] = useState(false);
  const { reduced } = usePreferences();

  useEffect(() => {
    const target = media.current;
    if (!target || requested || reduced || matchMedia("(prefers-reduced-motion: reduce)").matches || !supportsLanyard()) return;

    let near = false;
    const requestScene = () => {
      if (near && !document.hidden) setRequested(true);
    };
    const observer = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      requestScene();
    }, { rootMargin: "240px 0px" });

    observer.observe(target);
    document.addEventListener("visibilitychange", requestScene);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", requestScene);
    };
  }, [requested, reduced]);

  return (
    <figure className="about-portrait">
      <div className="about-portrait-media" ref={media}>
        {/* The static export ships pre-encoded, responsive WebP assets. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="about-photo"
          ref={photo}
          src="/assets/about-640.webp"
          srcSet="/assets/about-512.webp 512w, /assets/about-640.webp 640w, /assets/about-1071.webp 1071w"
          sizes="auto, (max-width: 820px) min(285px, calc(100vw - 40px)), calc((min(1124px, 100vw - 48px) - clamp(34px, 5.2vw, 74px)) / 3)"
          width={1071}
          height={1469}
          alt={translate(lang, "Portrait of Guilherme Nunes")}
          loading="lazy"
          decoding="async"
          onError={(event) => { event.currentTarget.hidden = true; }}
        />
        {requested && !reduced && (
          <Lanyard photo={photo} label={lang === "pt" ? "Virar retrato" : "Flip portrait"} />
        )}
      </div>
    </figure>
  );
}
