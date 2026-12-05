# Guilherme Nunes — Software / Backend Engineering Portfolio

Responsive Next.js portfolio with an Obsidian and orange palette, English and Brazilian Portuguese content, and detailed engineering case studies.

## Development

Requires Node.js 20.9+ and npm.

```bash
npm ci
npm run dev
```

Create and validate the GitHub Pages export:

```bash
npm run build
npm test
```

`next build` checks TypeScript and writes the static site to `out/`. The export test requires that build output. All pages are generated at build time; no application server is required by the published site.

## Routes and structure

- `/` and `/pt/`: localized portfolio home pages.
- `/projects/{p1grid,carbon,aguia,dca}/` and `/pt/projects/{slug}/`: case studies.
- `app/(en)/` and `app/(pt)/pt/`: route groups with correctly localized HTML documents and metadata.
- `components/portfolio/`: React UI, native Canvas sculpture, dialogs, and shared preferences.
- `content/projects.json`: localized project details, contributions, decisions, outcomes, and evidence links.
- `content/pt.json`: Portuguese translations for the home page and controls.
- `lib/portfolio/`: route helpers, metadata, and progressive section/disclosure motion.
- `public/assets/`: responsive architecture diagrams, real CarbonHunter pipeline evidence, and social cards.
- `app/globals.css`: responsive styling and Obsidian design tokens.

Project names and “case study” links open complete pages. Project artwork opens a quick-view dialog with a full-page link. The language switch preserves the project being viewed. Static text, case-study links, and résumé downloads work without JavaScript.

## Preferences and accessibility

Operating-system reduced motion takes precedence, and the sculpture's pause control cannot override it. Canvas rendering stops offscreen and in background tabs; narrower screens use fewer particles.

Navigation becomes a bottom dock below 900 px. Native dialogs support Escape and return focus to their trigger. Details/summary remains usable without animation support. View Transitions have a Web Animations fallback, and section navigation moves keyboard focus to the destination.

## Deployment and review

Pull requests targeting `master` run the production build and tests. The deployment job is skipped for pull requests. Merging into `master` triggers the existing GitHub Pages deployment of `out/`.

Canonical, alternate-language, sitemap, and social URLs use `https://guidonunes.github.io`, configured in `lib/portfolio/content.ts`. If the production domain changes, update that value. `trailingSlash: true` generates directory/index.html routes suitable for direct GitHub Pages requests.

Review checklist before merging:

- Desktop and mobile layouts in both languages, including 320 px and 200% zoom.
- Keyboard navigation, dialog focus, and the mobile dock.
- Motion preferences, rapid disclosure toggles, and section transitions on a real browser.
- Direct project URLs, back/forward navigation, copy actions, and résumé downloads.

## Content provenance

The approved prototype was ported into the existing React/Next.js application. Project-card artwork is illustrative; architecture diagrams are simplified documented component views. CarbonHunter includes a real repository pipeline screenshot with dated evidence and a link to its workflow run. Repository test counts are historical evidence, not tests rerun by the portfolio build.

Résumé links reuse the existing public `/resume.pdf`. The Portuguese UI identifies it as English. Newer EN/PT PDFs are not included because publication approval is still required. Existing public assets and their URLs are retained for compatibility.

## Validation scope

`npm test` checks all ten exported portfolio routes, links/assets, locale counterparts, metadata, sitemap, and DOM-based React interactions in both languages. Interaction tests run under React Strict Mode and cover effect cleanup, filters, dialogs, focus restoration, copy links, navigation, and reduced motion.

The DOM test environment mocks Canvas, geometry, native dialogs, and animation APIs. It verifies application behavior, not actual browser rendering, screen-reader output, physical devices, or Core Web Vitals. Those require the real-browser review above.

## Google Analytics 4

The shared document mounts the localized analytics control through the footer. It loads Next.js's `GoogleAnalytics` once per document after opt-in, on the known portfolio routes at `https://guidonunes.github.io`. Development, tests, preview origins and builds without a valid ID are inactive. For privacy, landings with query strings stay untracked even after opt-in. The preference still applies to subsequent visits without a query string.

Next.js reads `NEXT_PUBLIC_GA_MEASUREMENT_ID` at build time. The existing GitHub Pages workflow maps the repository variable to the Next.js build step. Use the placeholder in `.env.example` as a reference. The measurement ID is public configuration, and `.env.local` stays ignored.

The portfolio's links between pages load separate documents. The Google tag sends its normal page view after consent on each new document. The site sends no manual `page_view` events. Fragment navigation on either homepage or inside a case study stays on the same document. Keep page-load measurement and turn off browser-history page views for this stream so section links and history changes stay out of page-view counts. [Google's page-view guide](https://developers.google.com/analytics/devguides/collection/ga4/views)

### Consent and data handling

The English and Brazilian Portuguese controls offer equal opt-in and decline actions. The browser stores the choice locally for both languages. **Analytics preferences** in the footer reopens the choice. Withdrawal disables subsequent collection and clears the portfolio's first-party `_ga` and stream-specific `_ga_…` cookies. The choice syncs to other open tabs. Data Google already received remains subject to the property's retention settings. If local storage is blocked, the choice lasts for the current document. Analytics cookies use a 180-day lifetime without renewal on each event. [Google's tag privacy controls](https://developers.google.com/tag-platform/security/guides/privacy)

The tag receives canonical portfolio paths without fragments or queries, and only known same-origin paths as referrers. Custom events use fixed context and content IDs from the repository. GA4 still uses standard analytics measurements after opt-in, including cookies, browser information and approximate geography. Advertising consent stays denied and the tag disables Google signals and ad personalization. Review the bilingual notice and applicable LGPD, GDPR and cookie requirements against the actual property retention settings and data handling. [ANPD cookies guidance](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/anonimizado___guia_de_cookies.pdf) · [EDPB consent guidance](https://www.edpb.europa.eu/sme/be-compliant/process-personal-data-lawfully_en)

### Custom interactions

| Event | Recorded when |
| --- | --- |
| `view_work_clicked` | The hero's View Work link is activated. |
| `project_selected` | A visitor changes the Project Explorer selection by click or keyboard. |
| `case_study_opened` | A portfolio link to a project is activated from Selected Work, the Toolkit or adjacent case studies. Direct entries are covered by page views. |
| `resume_clicked` | A résumé link is activated from the hero, About, Contact or a case study. |
| `github_clicked` | A GitHub profile, repository or project evidence/source link is activated. |
| `linkedin_clicked` | The LinkedIn link in the hero or Contact is activated. |
| `email_clicked` | An email action is activated in the hero, Contact or a case study. |
| `language_changed` | The header language link is activated. |
| `credential_clicked` | A configured Education credential is activated. The current education entries have no public credential URLs. |
| `technology_project_clicked` | A case-study association in the Technical Toolkit is activated. This also records one `case_study_opened` event. |

`site_language` records the portfolio locale (`en` or `pt`), including the destination locale for a language change. It is separate from GA4's built-in browser `language` dimension. Depending on the event, parameters also include `previous_language`, `section`, `link_location`, `project_id`, `credential_id` and `technology_id`. Project IDs are the same as the case-study slugs.

Add new events to the typed map in `lib/portfolio/analytics.ts`. Use `TrackedLink` for links and pass the native activation event to `trackAnalytics` for other controls. One activation can record different event names, and each name is sent at most once for that activation. Interactions during script startup or blocking are skipped. Navigation never waits for analytics, so a click recorded before a page change does not establish that the destination loaded.

### GA4 property setup and verification

1. In **Admin → Data streams → Web → Enhanced measurement**, keep page loads on and turn off **Page changes based on browser history events**, **Outbound clicks**, **Site search**, **Form interactions** and **File downloads**. These settings prevent duplicate counts and limit automatic collection of raw destination URLs, search terms and related parameters. Keep custom interactions separate from automatic events such as `page_view`, `session_start` and `user_engagement`. [Enhanced Measurement options](https://support.google.com/analytics/answer/9216061)
2. Confirm email redaction is on in **Redact data**, review query-parameter redaction as a backstop, and verify Google signals, user-provided data collection and Ads integrations are off. Check the property's retention and data-sharing settings. [GA4 data redaction](https://support.google.com/analytics/answer/13544947)
3. After deployment, open the live site in a clean browser session. Before choosing and after declining, verify there are no Google tag requests or GA cookies. Opt in and open a homepage and a case study in both languages. Check **Reports → Realtime** for `page_view` and custom events. In **Admin → DebugView**, use a debug-enabled browser and a clean URL, then inspect event parameters. Tag Assistant's query-string debug signal prevents collection here. To debug subsequent events in the current consented document, run `gtag("set", "debug_mode", true)` in DevTools. Confirm a single page view per document load, no page view for a section jump, and no subsequent collection after withdrawal. [Realtime](https://support.google.com/analytics/answer/9271392) · [DebugView](https://support.google.com/analytics/answer/7201382?hl=en-40)
4. In **Admin → Custom definitions**, create event-scoped dimensions for the parameters you need, using their exact names. Start with `project_id`, `site_language`, `section` and `link_location`. Add `previous_language`, `technology_id` and `credential_id` when useful. [Event-scoped custom dimensions](https://support.google.com/analytics/answer/14239696)
5. Mark `resume_clicked` and `email_clicked` as key events in **Admin → Events**. They indicate professional interest through link activations. Download completion and email delivery are outside their measurement. [Mark events as key events](https://support.google.com/analytics/answer/13128484)
