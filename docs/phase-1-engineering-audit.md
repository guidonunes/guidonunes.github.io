# Phase 1 CI/CD Security and Engineering Reliability Audit

## Executive summary

The portfolio remains a Next.js static export served by GitHub Pages. The working tree modernizes the only deployment workflow, moves its application build to Node.js 24, gates publishing on lint and tests, and updates the dependency lockfile to versions that clear both npm audits. The local Node.js 24 build and Chromium smoke tests passed. GitHub run [73](https://github.com/guidonunes/guidonunes.github.io/actions/runs/47562412489) deployed the baseline commit `573ca8f`. The updated workflow awaits its first GitHub-hosted run.

| Severity | Confirmed finding | Disposition |
| --- | --- | --- |
| Critical, dependency severity | npm reported critical advisories in Next.js and `cross-spawn`. The Next.js critical findings require a request-handling server, and the `cross-spawn` findings affect Windows command execution. | Patched both dependency paths. GitHub Pages serves static files and the CI runner is Linux. |
| High | All four JavaScript actions in the workflow selected a retired Node.js runtime. The Pages artifact wrapper also used a Node.js 20 uploader. | Updated and pinned all five actions to verified release commits. |
| Medium | The original deploy gate omitted linting, and the build job inherited Pages and OIDC permissions. | Added lint before the build, kept export tests after the build, and scoped publish permissions to the deploy job. |
| Medium, pending review | Both public résumés contain an embedded binary attachment. | Preserved the supplied files. Review the attachments with the document owner before wider promotion. See the credential assessment. |
| Low | An analytics test emitted JSDOM navigation errors. A static export also exposed an incompatible `next start` script. | Corrected the test fixture and documented static preview in the README. |
| Informational | The repository contained unreachable prototype components, a superseded motion utility and an unused Tailwind v3-style configuration. | Removed the source with confirmed lack of consumers. Retained published assets and the active CSS build pipeline. |

## GitHub Actions and runtime compatibility

The action runtime is defined by each pinned action manifest. The application runtime comes from the separate `node-version: "24"` input to Setup Node. GitHub-hosted `ubuntu-latest` provides the runner support for Node.js 24 actions. GitHub retired the Node.js 20 action runtime in September 2026. [GitHub’s Node.js 20 retirement notice](https://github.blog/changelog/2026-09-23-node-20-is-no-longer-available-in-github-actions/)

| Action | Before | Pinned release | Runtime in release manifest |
| --- | --- | --- | --- |
| Checkout | `actions/checkout@v4` | `v7.0.1` | Node.js 24. [Release](https://github.com/actions/checkout/releases/tag/v7.0.1) |
| Setup Node | `actions/setup-node@v4` | `v7.2.0` | Node.js 24. [Release](https://github.com/actions/setup-node/releases/tag/v7.2.0) |
| Cache | `actions/cache@v4` | `v6.1.0` | Node.js 24. [Release](https://github.com/actions/cache/releases/tag/v6.1.0) |
| Upload Pages artifact | `actions/upload-pages-artifact@v3` | `v5.0.0` | Composite action using Upload Artifact v7 on Node.js 24. [Release](https://github.com/actions/upload-pages-artifact/releases/tag/v5.0.0) · [Nested action manifest](https://raw.githubusercontent.com/actions/upload-artifact/bbbca2ddaa5d8feaa63e36b76fdaad77386f024f/action.yml) |
| Deploy Pages | `actions/deploy-pages@v4` | `v5.0.1` | Node.js 24. [Release](https://github.com/actions/deploy-pages/releases/tag/v5.0.1) |

The clean install and static build passed with Node.js **24.23.0**, npm **11.21.3** and lockfile format 3. Next.js **16.5.0** requires Node.js 20.9 or later and accepts the existing React and React DOM **19.2.3** pair. `@next/third-parties` **16.5.0** accepts the Next.js 16 line. ESLint remains on version 9 with the matching `eslint-config-next` **16.5.0**. [Next.js release](https://github.com/vercel/next.js/releases/tag/v16.5.0) · [Static export requirements](https://nextjs.org/docs/app/guides/static-exports)

### Build and deployment gates

- Pull requests and pushes to `master` run `npm ci`, `npm run lint`, `npm run build`, and `npm test`. Tests run after the build because they open the generated HTML and assets. The export tests also fail when `out/` is missing, which replaces the old folder-existence step.
- Setup Node caches npm downloads using `package-lock.json`. A separate Next.js cache is scoped by runner OS, architecture, Node major and dependency lockfile, with the commit SHA as the exact key. Checkout uses `persist-credentials: false`.
- A successful `master` push uploads `./out` and enables deployment. The build job uses `contents: read`. The deploy job uses `pages: write` and `id-token: write` in `github-pages`. PRs run validation with read access. The per-ref concurrency group lets an active deployment complete.
- The build step receives `NEXT_PUBLIC_GA_MEASUREMENT_ID` from the existing repository variable. The application still validates the identifier and checks the production origin and consent before loading Google. [GitHub Pages publishing workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Dependency security

The 5 December 2026 registry report counted 18 affected package entries in the full tree and six with `--omit=dev`. Counts represent package entries and can include multiple advisories. Both patch verification runs returned zero.

| Audit | Before | After |
| --- | ---: | ---: |
| `npm audit` | 18 total, 2 critical, 12 high, 3 medium, 1 low | 0 |
| `npm audit --omit=dev` | 6 total, 1 critical, 4 high, 1 medium | 0 |

Next.js and its ESLint configuration moved within version 16 to the fixed 16.5.0 release. npm resolved remaining compatible fixes in the existing lockfile with a non-forced, lockfile-only audit fix. The clean install verified the resolved graph. The appendix lists affected versions, representative dependency paths, advisory IDs and the patched versions present in the verified lockfile.

Next.js’s critical Image Optimization, Windows server and Cache Components findings require server-side paths. GitHub Pages serves the exported files, the project uses unoptimized images, and the application has no Server Actions or live Next.js request handler. The production dependency tree also includes build helpers such as PostCSS, Sharp, Browserslist data, Nano ID, and the source-map consumer. The audit found no advisory with a confirmed reachable browser-runtime path in this static portfolio. [Next.js security advisories](https://github.com/vercel/next.js/security/advisories) · [Static export support](https://nextjs.org/docs/app/guides/static-exports)

`npm outdated` also reported newer React, Framer Motion, Lucide, JSDOM, TypeScript, and type packages. Broader compatibility upgrades remain separate from the verified security fixes.

## Exposed credentials and configuration

The redacted scan covered 126 tracked files, 389 historical blobs across 80 available commits, the baseline export, and all 134 files in the rebuilt export. It checked common token and private-key signatures, credential-like assignments, environment files, debug settings, and extractable PDF text. It found zero credential candidates in that scope. `.env.local` is ignored and had no entries in available history. The only tracked dotenv file is `.env.example`. The only public environment variable used by the app is the GA4 measurement identifier. The Google tag config uses the default non-debug mode.

Each supplied résumé has one embedded 24,298-byte binary. The two payloads differ. A public X.509 certificate was parseable within the English attachment, and the purpose of the full payloads remains unconfirmed. The visible PDF text and raw attachment bytes yielded no recognized credential signatures. Preserve both current PDFs and verify the attachments with the document owner. If the source or contents cannot be confirmed, generate plain PDFs for review before wider publication. This scan covers the available checkout and export. GitHub secret-scanning alerts and repository settings remain separate checks.

## Dead code and browser findings

- Removed the unreferenced prototype project dialog and Canvas sculpture, the uncalled `installPageMotion` utility, and the unused `cn` helper. The helper was the sole consumer of the direct `clsx` and `tailwind-merge` dependencies. Removed the dead status-pill styles and the obsolete Tailwind dark-class configuration. The current dark-only site uses the active PostCSS pipeline.
- Retained historical public artwork and alternate marks, such as `showcase.png`, `project-upside.png` and unused LinkedIn raster variants. They were absent from the normal route requests inspected, and inbound references are possible. Kept both résumé PDFs, local fonts, WebP assets, diagrams, evidence and metadata. The current source and export use the localized résumé paths.
- Removed the misleading `next start` script for the static export. The README describes a static server preview.
- Chromium exercised English and Portuguese homepages and CarbonHunter case studies. It checked project selection, section routing, language switching, case-dialog Escape and focus return, the mobile menu, and both PDFs. There were no browser console warnings, hydration errors, unhandled exceptions or failed static requests on those inspected journeys. The local preview sent no GA4 requests. Browser checks with intercepted Google requests exercised consent separately.
- The original analytics fixture let JSDOM attempt full-page navigation and log errors. The test now cancels the simulated navigation after React handles the click. It asserts the cancellation, a clean JSDOM error stream and the same analytics payload.

## Test coverage and validation

| Check | Result |
| --- | --- |
| Node.js 24 clean install using `npm ci` | Passed with npm 11.21.3 and the updated lockfile |
| `npm run lint`, `npm run build`, `npm test` | Passed. All ten localized routes, metadata, sitemap and both supplied PDFs verified |
| `npm audit` and `npm audit --omit=dev` after patching | Both clean |
| Workflow structure | YAML, pinned action manifests, step order, permissions, build variable, artifact path and deployment condition checked locally |
| Static browser smoke test | Four representative localized routes passed in Chromium |
| Analytics | Consent state, preference sync, withdrawal, cookie cleanup and typed events tested with the Google tag stubbed and external requests intercepted |

npm still reports the upstream `whatwg-encoding` deprecation from the JSDOM test tree and pending `allowScripts` coverage for two install hooks. The install and tests completed. Next.js also reported the local parent-directory lockfile and ignored it. These warnings do not affect the verified static artifact.

The DOM suite covers project selection, the mobile menu, Toolkit disclosure, localized paths and PDFs, GA4 gating, preference persistence and withdrawal, and selected payloads. Remaining coverage for a subsequent functional audit includes scroll/history and locale continuity as automated real-browser tests, every event at its production call site, browser blocked-storage cases, and Safari/Firefox keyboard and responsive testing. Live GA4 delivery and live PageSpeed were outside this local run.

## Files and rollback

- `.github/workflows/deploy.yml` contains the modernized CI and Pages deployment.
- `package.json` and `package-lock.json` contain the compatible package changes and the removal of the invalid static start script and unused helper dependencies.
- `app/globals.css`, `tailwind.config.ts`, `components/portfolio/project-dialog.tsx`, `components/portfolio/sculpture.tsx`, `lib/portfolio/page-motion.ts`, and `lib/utils.ts` cover the verified dead code cleanup.
- `tests/analytics.test.mjs` covers the corrected test fixture. The README documents the CI runtime, static preview and rollback.

The [rollback procedure](../README.md#restore-a-known-good-deployment) uses the last successful Pages commit as a reference, then publishes a reviewed revert through the current workflow. The known-good starting point for this audit is the successful baseline run linked above. Verify the replacement commit and the live routes after restoring service.

## Launch disposition and remaining checks

The audit found no unresolved critical dependency or application defect in the static build. Before announcing the launch, verify the purpose of the résumé attachments and confirm a successful GitHub-hosted build and Pages deployment for the updated workflow. If the attachment provenance remains unclear, review a fresh PDF export with the owner first.

In GitHub, verify that Pages still uses GitHub Actions, the build check is required for `master` if branch protection is enabled, and the `github-pages` environment is restricted to that branch. Confirm the repository GA4 variable matches the intended stream. After publishing, verify both locale routes and PDFs, check consent and event delivery on the real origin, and repeat PageSpeed Insights under comparable conditions. No rollback is required for the working-tree changes.

## Dependency advisory appendix

The table gives one or more representative paths from the pre-patch lockfile and the patched versions resolved and audited in this checkout. For every advisory listed below, the recorded remediation was to update the owning dependency or the compatible resolution in the lockfile.

| Package | Affected → patched version | Highest severity | Representative path and scope |
| --- | --- | --- | --- |
| `@babel/core` | `7.28.5` → `7.29.17` | Low | `eslint-config-next → eslint-plugin-react-hooks → @babel/core`<br>Dev dependency tree. Lint tooling. |
| `@humanfs/node` | `0.16.7` → `0.16.8` | Medium | `eslint → @humanfs/node`<br>Dev dependency tree. Lint tooling. |
| `ajv` | `6.12.6` → `6.15.0` | Medium | `eslint → ajv`<br>Dev dependency tree. Lint tooling. |
| `baseline-browser-mapping` | `2.9.11` → `2.11.42` | Medium | `next → baseline-browser-mapping`<br>Production dependency tree. Build browser-target data. |
| `brace-expansion` | `2.0.2`, `1.1.12` → `5.1.2`, `1.1.22` | High | `eslint-config-next → typescript-eslint → @typescript-eslint/typescript-estree → minimatch → brace-expansion`<br>`eslint → minimatch → brace-expansion`<br>Dev dependency tree. Lint tooling. |
| `browserslist` | `4.28.1` → `4.29.6` | High | `eslint-config-next → eslint-plugin-react-hooks → @babel/core → @babel/helper-compilation-targets → browserslist`<br>Dev dependency tree. Lint tooling. |
| `cross-spawn` | `7.0.6` → `7.1.2` | Critical | `eslint → cross-spawn`<br>Dev dependency tree. Lint tooling. |
| `flatted` | `3.3.3` → `3.6.1` | High | `eslint → file-entry-cache → flat-cache → flatted`<br>Dev dependency tree. Lint tooling. |
| `js-yaml` | `4.1.1` → `4.3.2` | High | `eslint → @eslint/eslintrc → js-yaml`<br>Dev dependency tree. Lint tooling. |
| `minimatch` | `9.0.5`, `3.1.2` → `11.0.10`, `3.1.5` | High | `eslint-config-next → typescript-eslint → @typescript-eslint/typescript-estree → minimatch`<br>`eslint → minimatch`<br>Dev dependency tree. Lint tooling. |
| `nanoid` | `3.3.11` → `3.3.20` | High | `next → postcss → nanoid`<br>Production dependency tree. PostCSS dependency. |
| `next` | `16.1.1` → `16.5.0` | Critical | `next`<br>Production dependency tree. Build and Next.js server features. |
| `picomatch` | `2.3.1`, `4.0.3` → `2.3.2`, `4.0.7` | High | `eslint-config-next → @next/eslint-plugin-next → fast-glob → micromatch → picomatch`<br>`eslint-config-next → eslint-import-resolver-typescript → tinyglobby → picomatch`<br>Dev dependency tree. Lint tooling. |
| `postcss` | `8.4.31`, `8.5.6` → `8.5.23` | High | `next → postcss`<br>`@tailwindcss/postcss → postcss`<br>Production dependency tree. Build CSS processing. |
| `sharp` | `0.34.5` → `0.35.6` | High | `next → sharp`<br>Production dependency tree. Optional image processing. |
| `source-map-js` | `1.2.1` → `1.3.0` | High | `next → postcss → source-map-js`<br>Production dependency tree. PostCSS source maps. |
| `ws` | `8.22.0` → `8.23.1` | High | `jsdom → ws`<br>Dev dependency tree. JSDOM test dependency. |
| `zod` | `4.3.5` → `4.6.7` | High | `eslint-config-next → eslint-plugin-react-hooks → zod`<br>Dev dependency tree. Lint tooling. |

### Registry advisory identifiers

Advisories are grouped by their registry severity within each package. Each link gives the advisory’s individual affected ranges and first fixed release.

- `@babel/core` (low) — [GHSA-4x5r-pxfx-6jf8](https://github.com/advisories/GHSA-4x5r-pxfx-6jf8)
- `@humanfs/node` (medium) — [GHSA-p498-v437-472g](https://github.com/advisories/GHSA-p498-v437-472g)
- `ajv` (medium) — [GHSA-2g4f-4pwh-qvx6](https://github.com/advisories/GHSA-2g4f-4pwh-qvx6)
- `baseline-browser-mapping` (medium) — [GHSA-w5vr-8v7q-w6rv](https://github.com/advisories/GHSA-w5vr-8v7q-w6rv)
- `brace-expansion` (high) — [GHSA-3jxr-9vmj-r5cp](https://github.com/advisories/GHSA-3jxr-9vmj-r5cp), [GHSA-mh99-v99m-4gvg](https://github.com/advisories/GHSA-mh99-v99m-4gvg), [GHSA-rgw5-rvv9-x895](https://github.com/advisories/GHSA-rgw5-rvv9-x895), [GHSA-qhr7-859c-m2p7](https://github.com/advisories/GHSA-qhr7-859c-m2p7), [GHSA-6j4f-fj2g-mc7p](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p)
- `brace-expansion` (medium) — [GHSA-f886-m6hf-6m8v](https://github.com/advisories/GHSA-f886-m6hf-6m8v), [GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr)
- `browserslist` (high) — [GHSA-c83g-rgw3-j3cx](https://github.com/advisories/GHSA-c83g-rgw3-j3cx), [GHSA-73wf-gq98-2v4g](https://github.com/advisories/GHSA-73wf-gq98-2v4g)
- `cross-spawn` (critical) — [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)
- `cross-spawn` (high) — [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh), [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f)
- `flatted` (high) — [GHSA-25h7-pfq9-p65f](https://github.com/advisories/GHSA-25h7-pfq9-p65f), [GHSA-rf6f-7fwh-wjgh](https://github.com/advisories/GHSA-rf6f-7fwh-wjgh)
- `js-yaml` (high) — [GHSA-52cp-r559-cp3m](https://github.com/advisories/GHSA-52cp-r559-cp3m), [GHSA-5p4m-2wfm-xmqj](https://github.com/advisories/GHSA-5p4m-2wfm-xmqj), [GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh)
- `js-yaml` (medium) — [GHSA-h67p-54hq-rp68](https://github.com/advisories/GHSA-h67p-54hq-rp68)
- `minimatch` (high) — [GHSA-3ppc-4f35-3m26](https://github.com/advisories/GHSA-3ppc-4f35-3m26), [GHSA-7r86-cg39-jmmj](https://github.com/advisories/GHSA-7r86-cg39-jmmj), [GHSA-23c5-xmqv-rm74](https://github.com/advisories/GHSA-23c5-xmqv-rm74)
- `minimatch` (medium) — [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4)
- `nanoid` (high) — [GHSA-28wg-ghj8-5hjv](https://github.com/advisories/GHSA-28wg-ghj8-5hjv), [GHSA-2v37-7h3g-55p8](https://github.com/advisories/GHSA-2v37-7h3g-55p8), [GHSA-xwg4-73v4-xw9w](https://github.com/advisories/GHSA-xwg4-73v4-xw9w)
- `next` (critical) — [GHSA-p293-qw3h-jr36](https://github.com/advisories/GHSA-p293-qw3h-jr36), [GHSA-2xp9-vwfh-vxw4](https://github.com/advisories/GHSA-2xp9-vwfh-vxw4), [GHSA-2464-fhr4-w9xw](https://github.com/advisories/GHSA-2464-fhr4-w9xw), [GHSA-673q-mjm6-r5xr](https://github.com/advisories/GHSA-673q-mjm6-r5xr)
- `next` (high) — [GHSA-h25m-26qc-wcjf](https://github.com/advisories/GHSA-h25m-26qc-wcjf), [GHSA-q4gf-8mx6-v5v3](https://github.com/advisories/GHSA-q4gf-8mx6-v5v3), [GHSA-8h8q-6873-q5fj](https://github.com/advisories/GHSA-8h8q-6873-q5fj), [GHSA-mg66-mrh9-m8jx](https://github.com/advisories/GHSA-mg66-mrh9-m8jx), [GHSA-c4j6-fc7j-m34r](https://github.com/advisories/GHSA-c4j6-fc7j-m34r), [GHSA-492v-c6pp-mqqv](https://github.com/advisories/GHSA-492v-c6pp-mqqv), [GHSA-267c-6grr-h53f](https://github.com/advisories/GHSA-267c-6grr-h53f), [GHSA-36qx-fr4f-26g5](https://github.com/advisories/GHSA-36qx-fr4f-26g5), [GHSA-6gpp-xcg3-4w24](https://github.com/advisories/GHSA-6gpp-xcg3-4w24), [GHSA-m99w-x7hq-7vfj](https://github.com/advisories/GHSA-m99w-x7hq-7vfj), [GHSA-89xv-2m56-2m9x](https://github.com/advisories/GHSA-89xv-2m56-2m9x), [GHSA-p9j2-gv94-2wf4](https://github.com/advisories/GHSA-p9j2-gv94-2wf4), [GHSA-cjq9-62q9-8jv4](https://github.com/advisories/GHSA-cjq9-62q9-8jv4), [GHSA-p3m5-59mp-jv5r](https://github.com/advisories/GHSA-p3m5-59mp-jv5r), [GHSA-26hh-7cqf-hhc6](https://github.com/advisories/GHSA-26hh-7cqf-hhc6)
- `next` (medium) — [GHSA-9g9p-9gw9-jx7f](https://github.com/advisories/GHSA-9g9p-9gw9-jx7f), [GHSA-ggv3-7p47-pfv8](https://github.com/advisories/GHSA-ggv3-7p47-pfv8), [GHSA-3x4c-7xq6-9pq8](https://github.com/advisories/GHSA-3x4c-7xq6-9pq8), [GHSA-h27x-g6w4-24gq](https://github.com/advisories/GHSA-h27x-g6w4-24gq), [GHSA-mq59-m269-xvcx](https://github.com/advisories/GHSA-mq59-m269-xvcx), [GHSA-5f7q-jpqc-wp7h](https://github.com/advisories/GHSA-5f7q-jpqc-wp7h), [GHSA-ffhc-5mcf-pf4q](https://github.com/advisories/GHSA-ffhc-5mcf-pf4q), [GHSA-gx5p-jg67-6x7h](https://github.com/advisories/GHSA-gx5p-jg67-6x7h), [GHSA-h64f-5h5j-jqjh](https://github.com/advisories/GHSA-h64f-5h5j-jqjh), [GHSA-wfc6-r584-vfw7](https://github.com/advisories/GHSA-wfc6-r584-vfw7), [GHSA-68g3-v927-f742](https://github.com/advisories/GHSA-68g3-v927-f742), [GHSA-4633-3j49-mh5q](https://github.com/advisories/GHSA-4633-3j49-mh5q), [GHSA-4c39-4ccg-62r3](https://github.com/advisories/GHSA-4c39-4ccg-62r3), [GHSA-q8wf-6r8g-63ch](https://github.com/advisories/GHSA-q8wf-6r8g-63ch), [GHSA-955p-x3mx-jcvp](https://github.com/advisories/GHSA-955p-x3mx-jcvp), [GHSA-4jqv-mc3x-m676](https://github.com/advisories/GHSA-4jqv-mc3x-m676), [GHSA-f87g-xv8r-7p7x](https://github.com/advisories/GHSA-f87g-xv8r-7p7x), [GHSA-mcj8-r9mp-w47p](https://github.com/advisories/GHSA-mcj8-r9mp-w47p), [GHSA-7qx7-33qx-rqx2](https://github.com/advisories/GHSA-7qx7-33qx-rqx2), [GHSA-f3mh-rxg3-f5g2](https://github.com/advisories/GHSA-f3mh-rxg3-f5g2), [GHSA-pc58-hwjq-p385](https://github.com/advisories/GHSA-pc58-hwjq-p385), [GHSA-rhh4-g77r-r9qj](https://github.com/advisories/GHSA-rhh4-g77r-r9qj)
- `next` (low) — [GHSA-jcc7-9wpm-mj36](https://github.com/advisories/GHSA-jcc7-9wpm-mj36), [GHSA-3g8h-86w9-wvmq](https://github.com/advisories/GHSA-3g8h-86w9-wvmq), [GHSA-vfv6-92ff-j949](https://github.com/advisories/GHSA-vfv6-92ff-j949), [GHSA-39w2-rjm5-chcv](https://github.com/advisories/GHSA-39w2-rjm5-chcv)
- `picomatch` (high) — [GHSA-c2c7-rcm5-vvqj](https://github.com/advisories/GHSA-c2c7-rcm5-vvqj)
- `picomatch` (medium) — [GHSA-3v7f-55p6-f55p](https://github.com/advisories/GHSA-3v7f-55p6-f55p)
- `postcss` (high) — [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q), [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849)
- `postcss` (medium) — [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93), [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp)
- `sharp` (high) — [GHSA-f88m-g3jw-g9cj](https://github.com/advisories/GHSA-f88m-g3jw-g9cj), [GHSA-rgj7-g3m4-5g8c](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c), [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w)
- `source-map-js` (high) — [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q)
- `ws` (high) — [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr)
- `zod` (high) — [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)
