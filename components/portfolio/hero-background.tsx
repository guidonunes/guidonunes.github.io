"use client";

import { useEffect, useRef } from "react";
import type { Locale } from "@/lib/portfolio/content";
import { usePreferences } from "./preferences";

const signalRoutes = [
  "M-80 443 H5 C79 443 94 412 118 331 S163 213 239 198 C303 185 313 125 398 125 H473 C526 125 563 98 589 58 L642 -22",
  "M1518 165 H1354 C1252 165 1205 204 1199 300 L1192 430 C1185 546 1136 596 1025 630 C911 665 884 769 751 769 H608 C538 769 502 800 467 854",
  "M-90 617 H45 C124 617 142 659 187 706 C222 744 263 752 321 752 H370 C412 752 442 729 464 692",
] as const;

const mobileIngress = "M-20 166 H17 C46 166 61 151 68 126 L74 104 C82 74 100 59 130 59 H172 C204 59 218 45 234 25 L260 -8";
const mobileEgress = "M-18 86 H18 C50 86 68 100 87 122 C108 147 126 160 157 160 H236 C271 160 295 146 309 123 C328 92 349 78 380 78 H459";

function MobileHeroNetwork() {
  return (
    <>
      <svg className="hero-network-mobile hero-network-mobile-start hero-network-remote" viewBox="0 0 440 220" preserveAspectRatio="xMidYMin slice" fill="none">
        <g className="hero-network-contours">
          <path d="M-18 149 H14 C37 149 46 136 53 112 L59 90 C70 59 94 42 127 42 H167 C191 42 205 30 220 11 L235 -8 M-18 182 H20 C54 182 76 164 84 135 L90 113 C97 88 110 76 135 76 H174 C211 76 233 60 249 38 L281 -8" />
          <path d="M461 56 H412 C384 56 372 66 346 96 C326 119 311 131 281 131 H257 M461 22 H401 C371 22 345 35 326 57" />
        </g>
        <g className="hero-network-routes">
          <path d={mobileIngress} />
          <path d="M460 39 H405 C377 39 358 50 340 72 L314 101 C300 116 288 119 268 119 H243 M74 104 C65 82 49 77 27 77 H-19" />
        </g>
        <g className="hero-network-registers">
          <path d="M126 53 v12 m6-12 v12 m6-12 v12 M385 34 v10 m5-10 v10 m5-10 v10" />
        </g>
        <g className="hero-network-junctions">
          <circle cx="74" cy="104" r="2.7" />
          <path d="M243 116 l3 3 -3 3 -3-3 z" />
        </g>
        <path className="hero-network-signal" d={mobileIngress} pathLength="100" />
      </svg>

      <svg className="hero-network-mobile hero-network-mobile-end hero-network-near" viewBox="0 0 440 220" preserveAspectRatio="xMidYMax slice" fill="none">
        <g className="hero-network-contours">
          <path d="M-18 103 H15 C43 103 56 116 73 136 C93 160 121 177 154 177 H239 C286 177 307 160 324 131 C339 107 357 95 382 95 H459 M-18 120 H13 C34 120 48 136 60 149 C92 184 120 194 152 194 H241 C290 194 320 172 339 140 C352 119 365 111 386 111 H459" />
          <path d="M-18 68 H22 C62 68 84 88 103 111 C122 134 132 143 161 143 H232 C262 143 279 131 295 107 C318 73 346 61 378 61 H459" />
        </g>
        <g className="hero-network-routes">
          <path d={mobileEgress} />
          <path d="M87 122 C106 142 124 113 151 113 H172 M309 123 C295 146 324 164 345 164 H366" />
        </g>
        <g className="hero-network-registers">
          <path d="M193 152 v16 m6-16 v16 m6-16 v16 M381 73 v10 m6-10 v10 m6-10 v10" />
        </g>
        <g className="hero-network-junctions">
          <circle cx="87" cy="122" r="2.7" />
          <circle cx="309" cy="123" r="2.7" />
          <path d="M172 110 l3 3 -3 3 -3-3 z M366 161 l3 3 -3 3 -3-3 z" />
        </g>
        <path className="hero-network-signal" d={mobileEgress} pathLength="100" />
      </svg>
    </>
  );
}

export function HeroBackground({ lang, paused, onToggleMotion }: { lang: Locale; paused: boolean; onToggleMotion: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced } = usePreferences();

  useEffect(() => {
    const network = ref.current;
    const hero = network?.parentElement;
    if (!network || !hero) return;
    if (reduced || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hero.toggleAttribute("data-intro-settled", true);
      return;
    }

    const finePointer = matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const controller = new AbortController();
    const { signal } = controller;
    let frame = 0;
    let inView = true;
    let playing = false;
    let pointerX = 0;
    let pointerY = 0;

    const resetPointer = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      network.style.removeProperty("--network-x");
      network.style.removeProperty("--network-y");
    };

    const syncPlayback = () => {
      playing = inView && !document.hidden && !paused;
      network.toggleAttribute("data-playing", playing);
      if (!playing) resetPointer();
    };

    const followPointer = ({ clientX, clientY, pointerType }: PointerEvent) => {
      if (!playing || !finePointer.matches || pointerType === "touch") return;
      pointerX = clientX;
      pointerY = clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        const { left, top, width, height } = hero.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (pointerX - left) / width));
        const y = Math.max(0, Math.min(1, (pointerY - top) / height));
        network.style.setProperty("--network-x", `${(x - 0.5) * 30}px`);
        network.style.setProperty("--network-y", `${(y - 0.5) * 24}px`);
        frame = 0;
      });
    };

    network.toggleAttribute("data-interactive", true);
    syncPlayback();
    const visibleFraction = 0.12;
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= visibleFraction;
      syncPlayback();
    }, { threshold: visibleFraction });
    observer?.observe(hero);
    hero.addEventListener("pointermove", followPointer, { passive: true, signal });
    hero.addEventListener("pointerleave", resetPointer, { signal });
    hero.addEventListener("pointercancel", resetPointer, { signal });
    window.addEventListener("blur", resetPointer, { signal });
    document.addEventListener("visibilitychange", syncPlayback, { signal });
    finePointer.addEventListener("change", resetPointer);

    return () => {
      observer?.disconnect();
      controller.abort();
      finePointer.removeEventListener("change", resetPointer);
      resetPointer();
      network.removeAttribute("data-playing");
      network.removeAttribute("data-interactive");
    };
  }, [paused, reduced]);

  const pauseLabel = lang === "pt" ? "Pausar animações do fundo e dos projetos" : "Pause background and project motion";
  const playLabel = lang === "pt" ? "Retomar animações do fundo e dos projetos" : "Resume background and project motion";

  return (
    <>
      <div className="hero-network" ref={ref} aria-hidden="true" data-paused={paused || undefined}>
        <svg className="hero-network-desktop hero-network-remote" viewBox="0 0 1440 900" preserveAspectRatio="none" fill="none">
          <g className="hero-network-contours">
            <path d="M-62 397 H3 C65 397 72 367 93 299 S140 190 209 179 C282 167 291 97 389 97 H468 C505 97 539 80 561 46 L604 -18" />
            <path d="M-65 374 H-3 C47 374 55 342 74 281 S123 169 198 156 C266 144 279 74 383 74 H465 C502 74 523 54 538 31 L570 -18" />
            <path d="M-62 466 H9 C87 466 110 434 142 343 S188 236 251 225 C324 212 330 151 401 151 H479 C544 151 585 116 612 73 L670 -16" />
            <path d="M1516 105 H1352 C1210 105 1150 172 1143 295 L1136 419 C1132 499 1094 552 1013 578 C873 623 850 717 738 717 H590 C520 717 467 760 429 823 L367 916" />
            <path d="M1516 82 H1346 C1201 82 1127 156 1119 287 L1113 407 C1109 482 1073 529 1005 552 C869 598 838 692 730 692 H582 C501 692 447 741 410 802 L335 916" />
            <path d="M1516 130 H1354 C1229 130 1177 182 1170 298 L1163 423 C1158 520 1115 572 1021 603 C891 646 869 743 744 743 H601 C526 743 478 785 444 840 L397 916" />
            <path d="M1516 190 H1356 C1264 190 1231 223 1226 306 L1218 434 C1212 563 1153 621 1037 655 C926 687 905 794 758 794 H614 C549 794 517 821 489 866 L457 916" />
            <path d="M1516 215 H1360 C1282 215 1256 245 1252 316 L1244 441 C1237 582 1168 644 1051 678 C944 709 913 819 771 819 H619 C559 819 533 842 511 877 L487 916" />
            <path d="M-66 644 H48 C117 644 133 677 163 715 C201 762 243 779 315 779 H365 C428 779 462 750 486 709 M-66 669 H48 C102 669 122 700 144 728 C186 782 241 804 310 804 H358 C440 804 479 771 506 724" />
            <path d="M1522 577 H1459 C1393 577 1354 607 1320 659 C1271 736 1217 760 1142 760 H1109 C1064 760 1037 792 1023 832 L993 916 M1522 600 H1465 C1407 600 1371 628 1342 675 C1296 752 1234 785 1147 785 H1117 C1085 785 1061 811 1047 848 L1022 916" />
          </g>
        </svg>

        <svg className="hero-network-desktop hero-network-near" viewBox="0 0 1440 900" preserveAspectRatio="none" fill="none">
          <g className="hero-network-routes">
            {signalRoutes.map((route) => <path key={route} d={route} />)}
            <path d="M118 331 C139 263 73 242 89 175 C98 141 128 128 165 128 H225 C273 128 286 104 307 71 M239 198 C292 189 304 237 350 228 L434 207" />
            <path d="M1512 260 H1363 C1306 260 1284 288 1281 333 L1276 434 C1273 481 1252 511 1208 526 L1167 540 M1199 300 C1202 243 1169 212 1117 206 L1056 201 C1012 198 987 176 975 149" />
            <path d="M1025 630 C975 645 938 630 902 652 L870 674 M187 706 C217 736 238 713 263 691 C281 675 300 670 322 670 H352" />
            <path d="M1462 627 C1401 627 1381 664 1355 703 C1303 779 1245 809 1155 809 H1117 C1095 809 1080 829 1075 845" />
          </g>

          <g className="hero-network-registers">
            <path d="M14 421 v43 M21 421 v43 M28 421 v43 M212 118 h18 m-9 -9 v18 M423 101 v48 m8 -48 v48 m8 -48 v48 M55 601 v54 m8 -54 v54 M1187 369 h22 m-11 -11 v22 M1309 259 h35 m-31 6 h27 m-23 6 h19 M1070 615 l17 37 m-11 -40 l17 36 M680 757 v44 m8 -44 v44 m8 -44 v44 M1186 803 v13 m8 -14 v13 m8 -14 v13" />
          </g>

          <g className="hero-network-junctions">
            <circle cx="118" cy="331" r="3.5" />
            <circle cx="239" cy="198" r="3" />
            <circle cx="1199" cy="300" r="3.5" />
            <circle cx="1167" cy="540" r="3" />
            <circle cx="1025" cy="630" r="4" />
            <circle cx="187" cy="706" r="3.5" />
            <circle cx="1075" cy="845" r="3" />
            <path d="M434 203 l4 4 -4 4 -4 -4 z M975 145 l4 4 -4 4 -4 -4 z M870 670 l4 4 -4 4 -4 -4 z M352 666 l4 4 -4 4 -4 -4 z" />
          </g>

          {signalRoutes.map((route) => (
            <path className="hero-network-signal" key={route} d={route} pathLength="100" />
          ))}
          <path className="hero-network-handoff" d={signalRoutes[1]} pathLength="100" />
        </svg>

        <MobileHeroNetwork />
      </div>

      <button
        type="button"
        className="hero-motion-toggle"
        aria-label={paused ? playLabel : pauseLabel}
        title={paused ? playLabel : pauseLabel}
        onClick={onToggleMotion}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <path d={paused ? "M5.5 3.5 12 8l-6.5 4.5z" : "M6 4v8m4-8v8"} />
        </svg>
      </button>
    </>
  );
}
