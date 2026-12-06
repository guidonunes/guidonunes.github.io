# Phase 2 functional reliability and code quality audit

The audit reviewed both homepages, all eight localized case-study pages, the content and route helpers, and the generated GitHub Pages export. The changes correct the case-study reading indicator and rapid Project Explorer selection, identify the completed FIAP degree accurately for assistive technology, and localize the hero's social-link label. The case-study Work link now uses the same localized destination helper as the header.

## Findings

| Severity | Finding | Resolution |
| --- | --- | --- |
| Medium | A case-study chapter could remain active after Back to top or after history restored a different reading position from the URL fragment. The chapter observer stopped waiting for the scroll without checking where it landed. | Reconcile the indicator at the reading threshold after scrolling settles. A jump outside the chapters clears the pending selection. Preserve intentional chapter selections when the browser reaches the bottom before it can align the selected heading. |
| Medium | Rapidly choosing projects and returning to the starting project before React's next render could leave the previous project open. | Compare activations with the most recent request, so the last choice wins and redundant activations still produce no additional event. |
| Low | FIAP's visible 2025–2026 range carried an accessible “Expected 2026” label despite the completed status. An unused Portuguese translation entry also described the old expected completion. | Record 2026 as the completion year and remove the stale entry. Preserve the visible timeline and avoid inferring a completion month. |
| Low | The Portuguese hero's social-link group used an English accessible label. | Give the group an explicit role and use a localized name. |
| Low | Case-study Work links assembled the anchor independently of the shared header configuration. | Reuse the shared localized section URL helper. |
| Informational | LinkedIn returned HTTP 999 to automated requests. Education has no public credential URLs configured. | Keep the existing profile URL. Verify it manually in a browser with normal access. The credential event remains covered by a test fixture. |

## Navigation, localization, and content

- The five public section fragments are `#work`, `#about`, `#toolkit`, `#education`, and `#contact`. The checks cover localized destinations, direct loads, heading clearance under the sticky header, section indicators, in-page history, the localized brand destination, and language switching from an active homepage section or the equivalent case study.
- Both localized homepages and all case-study counterparts have consistent route identities. The export checks localized document language, canonical and social URLs, alternate routes, one primary heading per page, and sitemap entries. Localized titles were reviewed from the metadata configuration and representative exports. The source review covered project copy, diagrams, technology labels, contact links, privacy, and control labels. Proper names, product names, and code identifiers are shared across languages.
- The three main technical qualifications are USP/Esalq's MBA in Software Engineering in progress, FIAP's Systems Analysis and Development degree completed in 2026 after starting in 2025, and Le Wagon's Full Stack Web Development Bootcamp completed in 2024. The law background appears in About and remains outside Education.
- AguiaX, CarbonHunter, and the DCA simulator were checked against the linked repositories and available local project sources. Their main stacks, project names, and relationships are consistent. CarbonHunter's 107 passing tests refer to the documented October 2026 recovery evidence. The portfolio build does not rerun those project tests. P1 Grid has no public repository link. Its dates, individual contributions, production usage, and client-facing scope remain owner-verifiable claims. [AguiaX architecture](https://github.com/guidonunes/aguiax/blob/master/README.md) · [CarbonHunter CI/CD evidence](https://github.com/guidonunes/Web.Fiap.Carbono/blob/master/docs/ci-cd-deployment.md) · [DCA simulator architecture](https://github.com/guidonunes/crypto_dca_simulator/blob/master/README.md)

## Links and résumés

- The static export verifies the file and fragment targets of internal links and checks the security attributes on links that open a new tab. All 10 distinct portfolio GitHub URLs and both localized Google privacy URLs returned HTTP 200 on direct requests. The GitHub checks include the profile, project repositories, source documents, and CarbonHunter workflow attempt. No external URL was replaced. [GitHub profile](https://github.com/guidonunes) · [CarbonHunter workflow evidence](https://github.com/guidonunes/Web.Fiap.Carbono/actions/runs/38304927773/attempts/1) · [Google privacy in English](https://policies.google.com/technologies/partner-sites?hl=en) · [Google privacy in Portuguese](https://policies.google.com/technologies/partner-sites?hl=pt-BR)
- Hero, About, Contact, and case studies resolve the PDFs through `resumePath`. Every English page links to `/resume-en.pdf` and every Brazilian Portuguese page links to `/resume-pt.pdf`. The files in `out/` match their originals byte for byte and extracted text confirms their respective languages. The links still open in a new tab. The generated export contains only the two localized résumé destinations.
- The contact links use a consistent `mailto:` address. This audit covered the destination without sending mail or testing inbox delivery. Credential links are optional and none are published in the current Education data.

## Changes and regression protection

| Files | Changes |
| --- | --- |
| `components/portfolio/case-chapters.tsx` | Reconcile chapter state after fragment navigation and cancel pending chapter state when leaving the chapter list. |
| `components/portfolio/case-study.tsx` | Use the shared localized Work route helper. |
| `components/portfolio/home.tsx`, `content/pt.json` | Give the social group a localized accessible name and remove outdated academic translation text. |
| `components/portfolio/project-explorer.tsx` | Keep consecutive selection requests consistent between renders. |
| `lib/portfolio/education.ts` | Store FIAP's confirmed completion year. |
| `tests/interactions.test.mjs` | Cover a restored reading position, a rapid jump back to top, and multiple project activations including a return to the starting project. |
| `tests/export.test.mjs` | Assert locale metadata, academic and accessibility labels, all Toolkit associations and matching case-study titles in both locales, safe new-tab links, and absence of the superseded PDF. |
| `README.md`, this report | Update architecture, localized résumé management, and prior PageSpeed Insights lab measurements. |

## Automated validation

`npm run lint`, `npm run build`, and `npm test` passed with Node.js 24.23.0. All 20 tests passed. TypeScript and static generation completed, and the export includes both homepages, all eight localized case studies, the sitemap, robots rules, and both PDFs. The build retry needed normal subprocess access for Next.js's TypeScript check. Next.js reported an ignored parent-directory lockfile on this workstation and used the repository lockfile. `git diff --check` passed.

The automated suite includes JSDOM interaction tests and static-export assertions. Browser geometry and native back/forward behavior were checked separately. The README records the supplied before-and-after Lighthouse lab results from PageSpeed Insights. This audit did not rerun Lighthouse or measure real-user performance.

## Production browser checks

| Area | Chromium result |
| --- | --- |
| Main header and footer | Checked all five section destinations and direct fragments in both locales, sticky-header clearance, smooth scrolling without intermediate indicator jumps, browser back and forward, Home, Back to top, and locale switches. The mobile drawer supported selection, Escape, outside dismissal, focus return and the desktop breakpoint. Reduced-motion and forced-colors checks passed. |
| Case studies | Checked native chapter anchors, history and the rapid Back to top sequence. The CarbonHunter figure dialog closed on Escape and returned focus. Both locales can jump to each homepage section from a case page. Copy link put the right localized URL on the clipboard and showed localized feedback. |
| Project Explorer | Selected all four projects by touch and verified the active preview and matching localized case link. Retested the rapid selection sequence that reproduced the defect. Verified the public repository links separately over HTTP. |
| Toolkit and Education | Checked touch opening, in-viewport popover placement, outside dismissal, and routing from a Portuguese technology association. Keyboard Enter, Tab, and Escape worked and restored focus to the Toolkit trigger. Education's two professional-development disclosures opened and closed by keyboard or touch and remained mutually exclusive. |
| Responsive layout | At 320, 375, 390, 768, 1024, 1440, and 1920 px, both homepages and both CarbonHunter pages had no horizontal overflow or header control overlap. Visible figure bounds and portrait aspect ratio passed the geometry checks. Checked the Portuguese header around its 800 px breakpoint and reviewed the open mobile menu screenshot. |
| Consent and résumé events | With the production origin and Google tag intercepted locally, checked localized privacy controls, opt-in and decline, persistence through locale changes, withdrawal and cookie removal, and initialization deduplication. Both PDFs returned `application/pdf`. `resume_clicked` reported the selected PDF's `resume_language` from each homepage section and both case-study locales. No events were sent to the live GA4 property. |
| Console and network | The local bilingual smoke test reported no console warnings, runtime exceptions, or failed static requests. It confirmed that the local origin did not load the Google tag. An initial combined run emitted a Chromium view-transition abort while emulating a preference change across navigation. Separate clean runs with stable preferences and reduced motion passed. |

## Remaining manual checks

- Open the LinkedIn profile in a regular browser to confirm availability.
- Confirm the privately evidenced P1 Grid role, dates, usage, and delivery claims before changing the approved case study.
- Physical-device touch behavior, Safari and Firefox rendering, 200% zoom, and screen-reader output were outside the Chromium run. Skipped live GA4 reporting and production smoke tests for this local change. Check those after a future deployment.
- Retain the résumé attachment provenance check documented in the [Phase 1 audit](phase-1-engineering-audit.md).

**Launch assessment.** The functional audit found no unresolved confirmed launch blocker. The fixes are in the working branch. No commit, push, or deployment was made.
