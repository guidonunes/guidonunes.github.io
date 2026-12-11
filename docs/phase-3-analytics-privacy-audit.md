# Phase 3 analytics and privacy audit

The portfolio initializes Google Analytics 4 only on allowlisted production pages after opt-in. The browser audit used the published Google tag with the local production export. It confirmed that Google also attempts automatic outbound `click` and `file_download` events alongside the portfolio's custom events. Disable those Enhanced Measurement options in the web stream to avoid collecting full link URLs and counting overlapping interactions. The consent panel now links to a bilingual portfolio-specific privacy notice.

## Initialization and navigation

- Next.js inlines the valid `NEXT_PUBLIC_GA_MEASUREMENT_ID` at build time. The Pages workflow passes the repository variable specifically to the build. A read-only comparison verified that the published homepage JavaScript includes the same configured public ID as the local build. The published HTML contains no Google tag preload or script.
- The shared consent control mounts Next.js's `GoogleAnalytics` after affirmative consent and only on the ten allowlisted portfolio pages at the production origin. Development, tests, previews, missing or invalid IDs, query-string landings, and the two privacy notice routes are excluded.
- Each eligible document receives one tag initialization and one `config` command. The tag supplies the initial page view. Locale switches, project links, and adjacent case-study links use native anchors and load a new document. In-page section links and their back/forward entries kept the original document and produced zero added page views in the sample. No application code manually emits `page_view`. [GA4 page views and history](https://developers.google.com/analytics/devguides/collection/ga4/views)
- `TrackedLink` records eligible primary and middle-button activations without delaying navigation. The event gate drops interactions while the tag is unavailable, blocks events before consent, and deduplicates the same event name for one activation. Toolkit links deliberately record two different events.

## Custom event inventory

`site_language` is included on every event. It records the current locale except on `language_changed`, where it records the destination locale. `section` and `link_location` are included as listed. The app passes `send_to` for routing to the configured stream.

| Event | Trigger | Other parameters |
| --- | --- | --- |
| `view_work_clicked` | Hero Work call to action | `section=hero`, `link_location=primary_action` |
| `project_selected` | Historical manual selection in the Project Explorer | `project_id`, `section=selected_work` |
| `project_exposed` | A dominant featured panel is visible for 750 ms at 65% of its readable height. The event is eligible once per project per homepage visit after consent. | `project_id`, `section=selected_work` |
| `case_study_opened` | Case-study link from the Explorer, a Toolkit association, or adjacent case navigation | Destination `project_id`, `section`, `link_location` |
| `resume_clicked` | Résumé link in Hero, About, Contact, or a case study | `resume_language`, `section`, `link_location`, optional case `project_id` |
| `github_clicked` | GitHub profile, project repository, or GitHub evidence/source link | `section`, `link_location`, optional `project_id` |
| `linkedin_clicked` | LinkedIn link in Hero or Contact | `section`, `link_location=social_links` |
| `email_clicked` | Email action in Hero or Contact, or the P1 Grid inquiry link | `section`, `link_location`, optional `project_id` |
| `language_changed` | Header language switch | `previous_language`, `section=header`, `link_location=language_selector` |
| `credential_clicked` | A configured Education verification link | `credential_id`, `section=education`, `link_location=credential`. Current Education entries have no public credential URL. The existing test verifies it with a fixture. |
| `technology_project_clicked` | Case-study link opened via a Toolkit technology | `technology_id`, destination `project_id`, `section=technical_toolkit`, `link_location=technology_association` |

| Parameter | Meaning |
| --- | --- |
| `site_language`, `previous_language`, `resume_language` | The site, prior site, and selected PDF languages. Each uses `en` or `pt`. GA4 also reports the browser language independently. |
| `section` | `header`, `hero`, `selected_work`, `about`, `technical_toolkit`, `education`, `contact`, or `case_study`. |
| `link_location` | Fixed position identifier, including `primary_action`, `social_links`, `project_preview`, `biography`, `technology_association`, `credential`, `language_selector`, `case_header`, `case_evidence`, `case_sources`, and `case_navigation`. |
| `project_id` | Case slug. `p1grid`, `carbon`, `aguia`, or `dca`. |
| `technology_id`, `credential_id` | Stable repository-defined technology or education identifiers. |
| `send_to` | Google tag routing field for the public Measurement ID. It is outside the custom dimension inventory. |

## Browser and network scope

Chromium ran the static export at the production origin through DevTools interception. It executed the downloadable Google tag for the configured stream. External DNS was disabled and every collection request was intercepted before transmission. This measures browser requests, cookie creation and storage directly. It does not measure Google server-side handling, Realtime, DebugView, or dashboard settings only visible to the property owner.

| Scenario | Observed preference and network behavior |
| --- | --- |
| First visit | No saved choice, Google script request, collection request, or GA cookie. A résumé interaction and the Work action before opt-in produced no queued custom event. |
| Decline | Stored `declined`. No Google script, collection request, or GA cookie. |
| Accept | Stored `accepted`. Loaded one tag, sent one page view, and created only the sampled `_ga` and stream-specific `_ga_…` cookies. Previously declined interactions were absent from the payloads. |
| Reload after declining | Still `declined`. Google scripts, collection attempts, and GA cookies remained absent. |
| Reload after accepting | Still `accepted`. One tag and page view for the new document. Both first-party cookies persisted. |
| Switch language | Consent persisted. One `language_changed` activation on the source page, and one page view for the Portuguese destination. The localized case-study page followed the same initialization rules. |
| Withdraw | Stored `declined` and removed both GA cookies. After the initial page view had reached the interceptor, link activation, scroll, a chapter jump, a visibility/page-hide simulation, and a direct test tag event produced zero collection attempts. The loaded script remained in memory. |
| Regrant | Stored `accepted` and restored the GA cookies and event collection. The existing tag resumed without a second script or `config` command. The test event generated while withdrawn did not replay. |

The first rapid-navigation run observed a previously authorized page view reach the interceptor around the withdrawal. The isolated withdrawal test first let that document's page view reach the interceptor and then tested new activity. Withdrawal does not cancel a hit the tag already queued with consent or remove data it already received.

Chromium reported the two cookies on the production domain at `/`, with `Secure`, `SameSite=Lax`, and expiration approximately 180 days after creation. All eight résumé activations across Hero, About, Contact, and a case study in each locale carried the expected `resume_language`, `site_language`, and `section`. Both privacy notices fit at 320 px without horizontal overflow and loaded without a Google tag even with consent already stored. The sampled browser routes emitted all nine custom event types with a live trigger. `credential_clicked` is covered by the credential fixture.

## Privacy and data minimization

- Custom parameters come from fixed locale, section and repository identifiers. The sampled custom requests contained no email addresses, telephone numbers, visitor names, form values, or raw destination URLs. The `mailto:` activation produced `email_clicked` without the address. The published site name in the page title is standard tag metadata.
- The tag's page location was the canonical portfolio URL. A synthetic same-origin referrer on a known case route was reduced to its canonical route. Synthetic unknown same-origin and external referrers with query values were omitted from the event payload. A query-string landing stayed untracked even with a stored opt-in. Visiting it cleared the site's GA cookies and kept the preference, so a later eligible page can start with a fresh analytics identifier. The HTTP referrer policy sends only the origin on cross-origin requests.
- Observed automatic calls included `page_view`, `scroll`, outbound `click`, and `file_download`. The last two sent full destination URLs for the sampled profile and résumé links after consent. These specific URLs contained no visitor data. Future URLs may carry private tokens or identifiers, and counting automatic and custom events together would overstate interactions. Turning off both automatic options is a dashboard correction. Site search and form interaction settings cannot be inferred from this site, which has no search or form. [Enhanced Measurement](https://support.google.com/analytics/answer/9216061) · [GA4 link parameters](https://support.google.com/analytics/table/13594742)
- The Google tag also sent standard analytics identifiers, session metadata, browser language, screen resolution and device/browser characteristics after opt-in. Google can derive approximate location. Advertising consent stays denied, and the site's tag configuration disables Google signals and advertising personalization. Sampled event requests had `npa=1`. Dashboard integrations, data sharing, Google signals, and retention still require owner verification. [Google tag privacy settings](https://developers.google.com/tag-platform/security/guides/privacy)

## Privacy notices

The original short consent prompt explained the purpose and how to change the preference. It linked only to Google's general notice, leaving the portfolio-specific processing, storage and withdrawal details implicit. The link now opens the corresponding static notice at `/privacy/` or `/pt/privacy/`. Both notices name GA4 and explain optional cookies, the measurement purpose, browser preference storage, withdrawal from the footer, data Google processes, and the configured 180-day cookie lifetime. The notices distinguish cookie lifetime from the GA4 retention settings for user-level and event-level data. They link to Google's localized processing explanation and give visitors a contact route. The actual property retention period remains unverified. [Google's data use](https://policies.google.com/technologies/partner-sites?hl=en) · [Google Analytics retention](https://support.google.com/analytics/answer/7667196)

## GA4 reporting and remaining dashboard work

1. In **Admin → Data streams → Web → Enhanced measurement**, turn off **Outbound clicks** and **File downloads**. Confirm **Page changes based on browser history events** stays off while page loads remain enabled. Turn off **Site search** and **Form interactions** if enabled. Review whether the observed automatic `scroll` event serves a reporting need. [Enhanced Measurement options](https://support.google.com/analytics/answer/9216061)
2. Confirm **Redact data** includes email redaction and relevant known query keys as a backstop. Confirm that Google signals, user-provided data collection, Ads links, and advertising personalization are disabled or absent. Review collection and sharing defaults, event and user retention, renewal on new activity, and any exports that retain data separately. Record the actual retention period in the notices once verified. Review the notices, Google's processing terms, and applicable LGPD/GDPR obligations for the owner's deployment. [GA4 data redaction](https://support.google.com/analytics/answer/13544947) · [GA4 retention](https://support.google.com/analytics/answer/7667196)
3. Mark `resume_clicked` and `email_clicked` as key events if the intent is to measure professional interest. They measure link activation. Download completion, message delivery, and hiring outcomes require separate evidence. [GA4 key events](https://support.google.com/analytics/answer/13128484)
4. Register event-scoped custom dimensions for `site_language`, `resume_language`, `project_id`, `section`, and `link_location`. Add `previous_language` and `technology_id` if the corresponding breakdowns are useful. Add `credential_id` once public credential links exist. [Event-scoped custom dimensions](https://support.google.com/analytics/answer/14239696)
5. After the dashboard changes and a future deployment, check Realtime and DebugView for the actual property. Verify the named custom events, including `resume_language`, and one page view per new eligible document. Confirm that neither outbound `click` nor `file_download` appears for the audited interactions.

## Modified files and validation

| Files | Changes |
| --- | --- |
| `app/(en)/privacy/page.tsx`, `app/(pt)/pt/privacy/page.tsx`, `components/portfolio/privacy-notice.tsx` | Add two localized static notices with reciprocal locale metadata, using existing portfolio typography and section styles. |
| `lib/portfolio/content.ts`, `components/portfolio/analytics-consent.tsx`, `app/globals.css` | Route the existing privacy link to the local notice in the current language and style the notice body. The short consent message, actions and tag lifecycle remain as before. |
| `tests/analytics.test.mjs`, `tests/export.test.mjs` | Verify localized notice links, their exclusion from the production tag, and the exported notice content and metadata. |
| `README.md`, this report | Record the notices, browser and network evidence, event inventory, and dashboard actions. |

`npm run lint`, `npm test`, and `npm run build` passed. All 21 tests passed. The static export contains the ten portfolio pages and both notices, plus the existing localized PDFs, sitemap and robots rules. `git diff --check` passed. The build reported an ignored lockfile outside the repository and used the repository lockfile. GitHub-hosted CI and a replacement Pages deployment were outside this audit.

With the tag deliberately blocked, Chromium still followed the Work anchor and opened the case study, and link activation caused no uncaught exception. The localhost export stayed untracked. Production dashboard delivery, other browsers, and property settings beyond the behavior exercised here remain unverified.

**Launch assessment.** The audit found no confirmed portfolio availability or consent-gating blocker. Disable the observed automatic link collection and verify the actual retention and data-sharing settings before declaring the production analytics privacy review complete. All changes are local to the working branch.
