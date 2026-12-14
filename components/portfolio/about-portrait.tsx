"use client";

import { useRef, type CSSProperties } from "react";
import { translate, type Locale } from "@/lib/portfolio/content";
import AboutLanyard from "./lanyard/about-lanyard";
import { posterFraming } from "./lanyard/framing";
import { usePreferences } from "./preferences";

export function AboutPortrait({ lang }: { lang: Locale }) {
  const photo = useRef<HTMLImageElement>(null);
  const { reduced } = usePreferences();

  return (
    <figure className="about-portrait">
      <div className="about-portrait-media">
        <div className="about-portrait-frame" style={posterFraming as CSSProperties}>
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
          {!reduced && (
            <AboutLanyard photo={photo} label={lang === "pt" ? "Virar retrato" : "Flip portrait"} />
          )}
        </div>
      </div>
    </figure>
  );
}
