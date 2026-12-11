# Guilherme Nunes — Software / Backend Engineering Portfolio

Personal backend engineering portfolio with English and Brazilian Portuguese homepages and four engineering case studies. Built with Next.js App Router, React and TypeScript, with CSS for the Obsidian design and Framer Motion for selected interactions. Tests use Node's test runner and JSDOM.

## Development

Use Node.js 24 and its bundled npm to match CI.

```bash
npm ci
npm run dev
```

Create and validate the GitHub Pages export:

```bash
npm run lint
npm run build
npm test
```

`next build` checks TypeScript and writes the static site to `out/`. The export test requires that build output. All pages are generated at build time; no application server is required by the published site.

Preview the exported site with `python3 -m http.server 4173 --bind 127.0.0.1 --directory out`.

## Routes and structure

- `/` and `/pt/`: localized portfolio home pages.
- `/projects/{p1grid,carbon,aguia,dca}/` and `/pt/projects/{slug}/`: case studies.
- `app/(en)/` and `app/(pt)/pt/`: route groups with correctly localized HTML documents and metadata.
- `components/portfolio/` contains the React UI, Data Pulse, case-study dialogs, and shared preferences.
- `content/projects.json`: localized project details, contributions, decisions, outcomes, and evidence links.
- `content/pt.json`: Portuguese translations for the home page and controls.
- `lib/portfolio/` contains route helpers, metadata, analytics, and portfolio content models.
- `public/assets/`: responsive architecture diagrams, real CarbonHunter pipeline evidence, and social cards.
- `app/globals.css`: responsive styling and Obsidian design tokens.

Featured Projects presents four panels in document order, with a native scroll stack when they fit the viewport. Each case-study link opens a complete page. The language switch preserves the current project or homepage section. Static text, case-study links, and résumé links are available without JavaScript.

The project stack adapts the sticky slots and overlap-based scale from React Bits. CSS pins the cards, and the shared home scroll controller updates the deck and progress indicator. The pause control, reduced-motion preference, and keyboard focus allow normal-flow reading. [React Bits Scroll Stack](https://reactbits.dev/components/scroll-stack)

## Preferences and accessibility

Data Pulse respects operating-system reduced motion and pauses offscreen and in background tabs. The trail follows the grid through compositor-friendly transforms.

Navigation uses a compact header menu at 800 px and below. Native case-study dialogs support Escape and return focus to their trigger. Disclosure controls remain usable with reduced motion. Native anchors move keyboard focus to section destinations.

## Deployment and review

Pull requests targeting `master` run the clean install, lint, production build, and tests. A successful push build on `master` uploads `out/` and triggers the GitHub Pages deployment. The build job has repository read access. The deploy job has the Pages and OIDC permissions required to publish.

The [Phase 1 engineering audit](docs/phase-1-engineering-audit.md) covers CI/CD and dependency security. The [Phase 2 functional audit](docs/phase-2-functional-audit.md) covers navigation, localization, interactions, and responsive checks.

Canonical URLs, hreflang links, the sitemap, robots.txt, and social metadata use `https://guidonunes.com`, configured in `lib/portfolio/content.ts`. The analytics origin check uses the same value. `trailingSlash: true` generates directory/index.html routes suitable for direct GitHub Pages requests.

Review checklist before merging:

- Desktop and mobile layouts in both languages, including 320 px and 200% zoom.
- Keyboard navigation, dialog focus, and the mobile header menu.
- Motion preferences, rapid disclosure toggles, and section transitions on a real browser.
- Direct project URLs, back/forward navigation, copy actions, and résumé downloads.

### Restore a known-good deployment

1. Open **Deployments → github-pages** in the repository. Find the last deployment marked successful that behaved as expected. Record its commit SHA and confirm the corresponding deploy job succeeded. [GitHub deployment history](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/view-deployment-history)
2. Start a revert branch from current `master`. Revert the problematic PR with GitHub's **Revert** action, or use `git revert <bad-commit>` for a regular or squash commit. For a merge commit, verify the first parent is `master` before using `git revert -m 1 <merge-commit>`. If several releases contributed to the regression, review the changes against the known-good SHA and revert them newest first as needed. Retain independent security fixes and the current publishing workflow wherever possible. [Reverting a pull request](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/reverting-a-pull-request)
3. Open the revert PR against `master`. Review the diff and wait for the build checks. Merging creates a new push and builds a replacement Pages artifact with the current workflow and repository variables.
4. Confirm the new deployment succeeded in the `github-pages` environment and corresponds to the revert commit. Open the published URL in a fresh browser and check both locales, a project route, both résumé PDFs, and analytics opt-in and withdrawal. Recheck the original regression on the live URL.

## Content provenance

The approved prototype was ported into the existing React/Next.js application. Project-card artwork is illustrative; architecture diagrams are simplified documented component views. CarbonHunter includes a real repository pipeline screenshot with dated evidence and a link to its workflow run. Repository test counts are historical evidence, not tests rerun by the portfolio build.

### Localized résumés

Replace `public/resume-en.pdf` and `public/resume-pt.pdf` in place when publishing an update. `resumePath` in `lib/portfolio/content.ts` maps the page locale to the correct file for Hero, About, Contact, and case studies. Check both PDF destinations after rebuilding. With analytics consent, `resume_clicked` records the selected file language as `resume_language`.

## Performance engineering

These are before-and-after Lighthouse lab measurements from PageSpeed Insights. Results vary with test conditions. The table does not represent field measurements from real users.

| Metric | Before | After |
| --- | ---: | ---: |
| Mobile performance | 75 | 100 |
| Desktop performance | 93 | 100 |
| Mobile LCP | 6.4 s | 0.9 s |
| Desktop LCP | 1.7 s | 0.5 s |
| Mobile Speed Index | 4.0 s | 1.2 s |
| Mobile CLS | 0.007 | 0 |

The export serves a responsive, lazy-loaded WebP portrait and small WebP assets for the header logo and LinkedIn mark. The shared document loads local variable WOFF2 fonts with `display: swap`, preloading Plus Jakarta Sans and Inter while loading JetBrains Mono on demand. Hero content is visible on the first render. GitHub Pages serves production assets with `Cache-Control: max-age=600`. Static export controls asset content and filenames, while the host sets the response cache lifetime. The [post-redesign performance audit](docs/post-redesign-performance-audit.md) records the measurements and trace findings.

## Validation scope

`npm test` checks all ten exported portfolio routes, links and assets, locale counterparts, metadata, sitemap, and localized PDFs. DOM tests cover keyboard project selection, the mobile menu, Toolkit disclosure, reduced motion, and GA4 initialization, consent, withdrawal, and selected payloads.

The DOM test environment uses mocked geometry and browser APIs. Real-browser review covers scroll-based navigation, focus in case-study dialogs, rendering, and performance on physical devices.

## Google Analytics 4

The shared document mounts the localized analytics control through the footer. The control becomes active after hydration on eligible portfolio routes at `https://guidonunes.com` when the build has a valid Measurement ID. The `GoogleAnalytics` integration and tag load on demand after opt-in, once per document. Development, tests, preview origins and builds without a valid ID are inactive. For privacy, landings with query strings stay untracked even after opt-in. The preference still applies to subsequent visits without a query string.

Next.js reads `NEXT_PUBLIC_GA_MEASUREMENT_ID` at build time. The existing GitHub Pages workflow maps the repository variable to the Next.js build step. Use the placeholder in `.env.example` as a reference. The measurement ID is public configuration, and `.env.local` stays ignored.

The portfolio's links between pages load separate documents. The Google tag sends its normal page view after consent on each new document. The site sends no manual `page_view` events. Fragment navigation on either homepage or inside a case study stays on the same document. Keep page-load measurement and turn off browser-history page views for this stream so section links and history changes stay out of page-view counts. [Google's page-view guide](https://developers.google.com/analytics/devguides/collection/ga4/views)

### Consent and data handling

The English and Brazilian Portuguese controls offer equal opt-in and decline actions. The browser stores one choice for both languages on the same origin. Visitors select their preference on their first visit to the custom domain. **Analytics preferences** in the footer reopens the choice. Withdrawal prevents recording new activity and clears the portfolio's first-party `_ga` and stream-specific `_ga_…` cookies. The choice syncs to other open tabs. If local storage is blocked, the choice lasts for the current document. Analytics cookies use a 180-day lifetime without renewal on each event. The panel links to the untracked privacy notices at `/privacy/` and `/pt/privacy/`. [Google's tag privacy controls](https://developers.google.com/tag-platform/security/guides/privacy)

The tag receives canonical portfolio paths without fragments or queries, and only known same-origin paths as referrers. Custom events use fixed context and content IDs from the repository. GA4 still uses standard analytics measurements after opt-in, including cookies, browser information and approximate geography. Advertising consent stays denied and the tag disables Google signals and ad personalization. Review the bilingual notice and applicable LGPD, GDPR and cookie requirements against the actual property retention settings and data handling. [ANPD cookies guidance](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/anonimizado___guia_de_cookies.pdf) · [EDPB consent guidance](https://www.edpb.europa.eu/sme/be-compliant/process-personal-data-lawfully_en)

### Custom interactions

| Event | Recorded when |
| --- | --- |
| `view_work_clicked` | The hero's View Work link is activated. |
| `project_exposed` | A featured project is dominant and at least 65% of its readable height is visible for 750 ms. Each project counts once per homepage visit after analytics opt-in. Historical `project_selected` data measures manual selection. |
| `case_study_opened` | A portfolio link to a project is activated from Selected Work, the Toolkit or adjacent case studies. Direct entries are covered by page views. |
| `resume_clicked` | A résumé link is activated from the hero, About, Contact or a case study. `resume_language` identifies the PDF language (`en` or `pt`). |
| `github_clicked` | A GitHub profile, repository or project evidence/source link is activated. |
| `linkedin_clicked` | The LinkedIn link in the hero or Contact is activated. |
| `email_clicked` | An email action is activated in the hero, Contact or a case study. |
| `language_changed` | The header language link is activated. |
| `technology_project_clicked` | A case-study association in the Technical Toolkit is activated. This also records one `case_study_opened` event. |

`site_language` records the portfolio locale (`en` or `pt`), including the destination locale for a language change. It is separate from GA4's built-in browser `language` dimension. Depending on the event, parameters also include `previous_language`, `resume_language`, `section`, `link_location`, `project_id` and `technology_id`. Project IDs are the same as the case-study slugs.

Add new events to the typed map in `lib/portfolio/analytics.ts`. Use `TrackedLink` for links and pass the native activation event to `trackAnalytics` for other controls. One activation can record different event names, and each name is sent at most once for that activation. Interactions during script startup or blocking are skipped. Navigation never waits for analytics, so a click recorded before a page change does not establish that the destination loaded.

### GA4 property setup and verification

The [Phase 3 analytics and privacy audit](docs/phase-3-analytics-privacy-audit.md) records the browser findings and required dashboard checks. The sampled tag still generated automatic outbound `click` and `file_download` events alongside the portfolio's custom events.

1. In **Admin → Data streams → Web → Enhanced measurement**, keep page loads on and turn off **Page changes based on browser history events**, **Outbound clicks**, **Site search**, **Form interactions** and **File downloads**. These settings prevent duplicate counts and limit automatic collection of raw destination URLs, search terms and related parameters. Keep custom interactions separate from automatic events such as `page_view`, `session_start` and `user_engagement`. [Enhanced Measurement options](https://support.google.com/analytics/answer/9216061)
2. Confirm email redaction is on in **Redact data**, review query-parameter redaction as a backstop, and verify Google signals, user-provided data collection and Ads integrations are off. Check the property's retention and data-sharing settings. [GA4 data redaction](https://support.google.com/analytics/answer/13544947)
3. After deployment, open the live site in a clean browser session. Before choosing and after declining, verify there are no Google tag requests or GA cookies. Opt in and open a homepage and a case study in both languages. Check **Reports → Realtime** for `page_view` and custom events. In **Admin → DebugView**, use a debug-enabled browser and a clean URL, then inspect event parameters. Tag Assistant's query-string debug signal prevents collection here. To debug subsequent events in the current consented document, run `gtag("set", "debug_mode", true)` in DevTools. Confirm a single page view per document load, no page view for a section jump, and no subsequent collection after withdrawal. [Realtime](https://support.google.com/analytics/answer/9271392) · [DebugView](https://support.google.com/analytics/answer/7201382?hl=en-40)
4. In **Admin → Custom definitions**, create event-scoped dimensions for the parameters you need, using their exact names. Start with `project_id`, `site_language`, `section` and `link_location`. Add `resume_language`, `previous_language` and `technology_id` when useful. [Event-scoped custom dimensions](https://support.google.com/analytics/answer/14239696)
5. Mark `resume_clicked` and `email_clicked` as key events in **Admin → Events**. They indicate professional interest through link activations. Download completion and email delivery are outside their measurement. [Mark events as key events](https://support.google.com/analytics/answer/13128484)
