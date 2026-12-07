# Post-redesign performance audit

## Measurement setup

The comparison uses three cold mobile navigations per version in Lighthouse 13.7.0 and Chrome 158.0.8127.107. A local HTTPS server served the saved pre-change and optimized Next.js exports at `https://guidonunes.com` through Chrome's loopback host mapping. Both exports used the same 412 px viewport, 1.75× device pixel ratio, simulated 150 ms RTT, 1.6 Mbps download throughput, 4× CPU slowdown, and 600-second cache policy. Each run started with an undecided analytics preference. The default Lighthouse JSON, HTML, trace, and filmstrip captures are in `/tmp/portfolio-perf-audit`.

A separate live run reproduced the 48 animation warnings and measured 2.73 s for Speed Index. The reported PageSpeed Insights result of 4.3 s and the earlier 1.2 s use different runs. The comparisons below use matched local conditions.

## Median mobile results

| Metric | Before | Optimized |
| --- | ---: | ---: |
| Performance score | 89 | 96 |
| FCP | 1.11 s | 1.11 s |
| LCP | 1.11 s | 1.11 s |
| Speed Index | 1.72 s | 1.56 s |
| Total Blocking Time | 437 ms | 210 ms |
| CLS | 0 | 0 |
| Accessibility / Best Practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 |
| Non-composited animations | 48 | 0 |
| Late trace `Paint` events | 157 | 0 |
| Initial JavaScript transferred | 218.41 KiB | 214.15 KiB |
| Total transferred | 407.73 KiB | 379.35 KiB |

Speed Index ranged from 1.54–1.82 s before and 1.32–1.65 s after. Total Blocking Time ranged from 193–663 ms before and 168–361 ms after. The overlap shows that those metrics vary across runs. The animation count and transfer sizes were consistent within each version, and each optimized trace contained zero late paints. The optimized measurements apply to the local static export.

## What the traces show

The live filmstrip shows the hero headline, description and CTAs in the first painted frame at approximately 1.12 s. The consent banner starts appearing in the 1.47 s frame and is fully visible by the 1.96 s frame. Chrome then continues to capture small changes in the ambient grid through 3.92 s. The hero description is the recorded LCP element.

Lighthouse attributes all 48 non-composited startup animations to `path.data-pulse-trail` in `DataPulseBackground`. The `data-pulse-travel` keyframes animated `stroke-dashoffset`. The mobile rule hid seven of fifteen strokes on each of the six routes, leaving eight animated paths per route. The header, mobile hero text, consent banner and below-the-fold sections account for zero of those 48 warnings. Header transitions respond to scrolling and navigation. Project Explorer, About, Toolkit, Education and Contact already gate their entrance motion on intersection. The Explorer's diagram pulse and accordion height changes run in response to selection.

Two additional diagnostic runs changed one baseline CSS behavior each. Freezing the pulse reduced the late `Paint` count to two and moved the last recorded visual change from roughly 2.8 s to 1.29 s. Making the banner appear immediately still left 164 late paints and visual changes through 2.88 s. A late paint here is a trace `Paint` event recorded more than 600 ms after observed LCP. This isolates the source of continued repainting. Minor pulse movement contributes little to the frame-weighted Speed Index, and the isolated tests did not reproduce the historical gap.

## Changes

| Files | Change |
| --- | --- |
| `components/portfolio/data-pulse-background.tsx`, `app/globals.css` | Render each of the six existing right-angle routes as two clipped transforms sharing the same animation clock. Preserve grid snapping, staggered timing, pointer response and offscreen and reduced-motion handling. Keep desktop hero text and actions visible throughout their shorter-distance entrance. |
| `components/portfolio/about-section.tsx`, `public/assets/about-512.webp` | Add a 512 × 702 WebP and match `sizes` to the mobile portrait width and desktop grid track. Keep lazy loading, intrinsic dimensions and the higher-density variants. |
| `components/portfolio/analytics-consent.tsx`, `components/portfolio/google-analytics.tsx`, `lib/portfolio/analytics.ts` | Show the initial consent panel as soon as it becomes eligible. Preserve the entrance when the visitor opens preferences from the footer. Load the optional Google integration after affirmative consent and reuse the existing command queue for typed events. A failed optional chunk leaves the portfolio usable. |
| `tests/analytics.test.mjs`, `tests/export.test.mjs`, `tests/interactions.test.mjs` | Check deferred analytics startup, exported portrait candidates and pulse geometry under both motion preferences. |
| `README.md` | Document the cache policy, deferred analytics integration and updated rendering behavior. |

At the Lighthouse viewport the portrait measures 285 CSS px wide, or about 499 device px at 1.75×. Chrome selects the 39,332-byte 512 px file in place of the 63,882-byte 640 px file. Browser checks at 320, 390, 412, 768 and 1440 px confirmed the source selection and reserved aspect ratio in both locales. The 640 px source still serves 285 px portraits at 2×, and the 1071 px source serves the 350 px desktop portrait at 2×.

## JavaScript and hosting limits

Turbopack's production analyzer attributes roughly 52 KiB of the 80 KiB unused-JavaScript estimate to two Next.js and React runtime chunks. The third chunk contributes about 28 KiB and contains Framer Motion, Motion DOM and a smaller amount of application and framework code. A navigation-only coverage trace leaves interaction features idle. The 14 KiB legacy-JavaScript estimate comes from the Next.js polyfill module in the runtime chunk. The framework compatibility target and synchronous rendering of the approved interactive sections remain in place.

The Google integration and its package barrel now sit in a separately loaded client chunk. Chrome verified that neither that chunk nor a Google request starts before opt-in, that withdrawal during the chunk download prevents the tag from being requested, and that a blocked integration leaves the preferences control usable. Existing tests exercise the origin gate, query-string handling, event payloads, cookie clearing and consent across tabs.

Live GitHub Pages asset responses carry `Cache-Control: max-age=600`. The live Lighthouse run estimated 365 KiB of potential repeat-visit cache savings, compared with the reported 374 KiB from the earlier audit. This is a hosting response-header policy. Static export and versioned filenames control invalidation, while GitHub Pages sets the cache lifetime.
