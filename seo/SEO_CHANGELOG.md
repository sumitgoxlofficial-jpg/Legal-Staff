# Directory discovery branch

[Phase 11 onward change records and rollback notes](changes/)
[Vercel preview storage, test procedure and rollback](DEPLOYMENT_STORAGE.md)

Phase 19 — [Defer results work and profile photos](changes/19.md)

Phase 18 — [Directory font delivery, test evidence and rollback](changes/18.md)

**PR #145 release scope** — Existing directory_profiles and flat verified-profile sitemap remain active. Permission ledger, migration 0056, withdrawal triggers and sharding described below belong to phase 2 only. No legal clearance or new profile inventory is implied.

2026-12-22 — Reviewed baseline 987faea. See SEO_AUDIT_REPORT for local evidence. Changes cover directory.html, index.html, generated product-tour.html, seo/build.mjs, seo/pages/tools.mjs, sitemap.xml, vercel.json, .vercelignore, api/_lib.js, api/advocate.js, api/advocates-sitemap.js, Supabase migration 0056, tests, audit scripts, Actions definitions and repository guidance.

Phase 2 release held. Require counsel, approved permission inventory, staging migration, preview QA, required checks and owner approval. Deploy database compatibility first. Test verified, unapproved, edited, revoked and deleted records with a clean cache. No production writes authorized by this change.

Rollback by restoring the last approved Vercel deployment only if it respects current permission withdrawals. Otherwise keep the profile route and sitemap disabled at the edge, retain the permission ledger, and revert the affected UI commit in a follow-up branch. Never restore public access for withdrawn profiles. Check /directory, /sign, WhatsApp routes, XML and application status after rollback.

## Phase 2 draft
Staging only. Apply 0056 and run scripts/seo/profile-preflight.sql as database owner before rollout. Any unexpected public URL blocks release. Review all losses against documented permissions and obtain explicit owner approval before cutover. Never backfill consent from payment. No production rollout in this draft.

## Phase 2 deployment
Default mode preserves the current directory_profiles RPC and flat verified sitemap. No live migration or activation in this release. After counsel approval, apply 0056 in staging, populate documented permissions, run the preflight, and set DIRECTORY_REVIEWED_SEARCH=1 in staging. Test removals and both XML routes before authorized production activation. Once activated never unset the flag or revert to legacy permissions after a withdrawal. If necessary disable public profile endpoints at the edge while fixing the reviewed path. Audit supports both XML formats.

## Phase 3 — mobile discovery
Added a court selector beside the main search controls using courts in loaded listings. Grouped cities and districts in one pass and reused normalized profiles when filtering. Delayed loading the footer logo and omitted the background MP4 source for reduced-motion and data-saver users. No new indexable pages, pricing changes or database migration.

Local Chromium checks passed for combined city, court and practice searches, photo pagination, no-JS fallback, reduced motion, registration entry and consent-gated events. Static checks covered 94 URLs and 100 generated pages. Lighthouse 12.8.2 simulated mobile runs against local copies of 3dbff15 and phase 3 scored 61 and 62 for performance, 100 for SEO and accessibility on both. LCP measured 7.89 s and 6.56 s respectively. Single-run differences may reflect noise. Production field data unavailable. Roll back by reverting the phase 3 commit, leaving phase 2 server configuration intact.

## Phase 4 — finding an advocate and checking enrolment
Added /guide/find-an-advocate-in-india to the static generator and sitemap. Linked the guide from the directory with and without JavaScript, corrected the listing eligibility copy, and mapped three educational queries to the guide. The directory remains the search destination. No profile permission or pricing changes.

Verified 95 sitemap URLs, 101 generated pages, nine profile tests, mobile search and registration, and no-script navigation in both directions. Local mobile Lighthouse on the guide measured SEO 100, performance 98, accessibility 96 and LCP 2.12 s. Contrast was flagged on the shared pricing link. No production measurements. Review the council guidance and official link before publication. Revert the phase 4 commit to roll back the guide, links and sitemap together.

## Phase 5 — accessible directory navigation and crawl paths
Fixed the light footer button's inherited grey text and white hover text. Added visible keyboard outlines on dark navigation, respected reduced-motion scrolling and added a keyboard shortcut to the directory search without changing its URL. The browser test checks the first Tab stop, search focus and WCAG contrast for default, hover and keyboard focus.

The audit now follows static links from home, so isolated clusters cannot pass by linking to each other. It reached 95 sitemap URLs, including /directory at depth one and the search guide at depth two. An in-memory disconnected homepage failed as expected. This is a source-level check, not evidence of search engine indexing.

Local mobile Lighthouse for the guide measured accessibility 100 (previously 96), SEO 100 and performance 97 (previously 98). The previous color contrast finding passed. Single lab runs are not production field data. Roll back by reverting the phase 5 commit. No migration or indexing permission changes.

## Phase 6 — directory background video
The directory shows its existing poster until the document finishes loading and the hero is visible. Pause when offscreen or hidden, detach the MP4 for reduced motion or data saving, and clean up observers on navigation. Browsers without IntersectionObserver retain the poster. No route, data, billing or permission changes.

Real Chromium playback paused on scroll. The codec-independent mobile test simulates tab visibility and preference changes. Local Lighthouse 12.8.2 mobile runs against a29ed22 and this change measured performance 54 → 63, LCP 7.50 → 6.55 seconds, total blocking time 589 → 327 ms, CLS 0 on both, accessibility and SEO 100 on both. Single runs vary. Field data remains unavailable and LCP still exceeds 2.5 seconds. Revert the phase 6 commit to restore the previous playback behavior.

## Phase 7 — webmaster connections
Added a read-only weekly check, a private local Search Console comparison, manual static sitemap requests, and production-gated IndexNow notifications for two public pages. A public verification file is included. No DNS change, account connection or submission performed. Eight isolated tests cover provider routing, credential handling, public report redaction, date windows, allowlists and rejection paths. Static audit passed 95 URLs. Production and provider requests blocked by the workspace proxy or unavailable account access. Disable the Search platforms workflow and revert the phase 7 commit to remove the code and ownership file. Revoke configured access separately if needed.

## Phase 8 — consent-based directory measurement
Added allowlisted event names, validated registration milestones, document check attempts and verified responses, checkout opening and server-confirmed nonduplicate payment signals. Added a private aggregate GA4 Data API comparison. Delivery defaults off and requires an approved consent manager, explicit opt-in, separate configuration and an existing production tag container. No live GA4 connection, conversion figures, payment or document submission.

Eight offline tests cover the actual form logic, mock checkout and verification, event privacy, withdrawal, error isolation and private reporting. Mobile search and registration entry, five directory filter/photo tests, nine profile API tests, 95 sitemap URLs and 101 generated pages passed. Disable directoryAnalytics and withdraw the analytics tag before reverting this change. No database rollback required.
## Phase 9 — reviewed search readiness
Added migration 0057, a private shared eligibility view, ownership-transfer revocation, bounded sharding, minimal legacy API reads, aggregate preflight and a read-only rollout check. See DIRECTORY_ARCHITECTURE.md for activation and rollback. No production migration, profile publication or setting change. Legacy mode remains the default.

Local checks passed 151 PostgreSQL hardening assertions plus eligibility, revocation, repeat migration and rollout checks, 12 API tests, mobile interaction tests, 312 browser checks, 95 sitemap URLs and 101 generated pages. Simulated up to 500,000 identifiers without creating profiles. No production capacity or indexing conclusions. Before activation revert the API commit if necessary. After activation use hold mode and keep the ledger intact.

## Phase 10 — category architecture
Built on Phase 9. Added migration 0058, a browse hub, five server-rendered category types, a separate XML endpoint and local text filtering. All publication controls default off. No actual listings or category claims were generated. The existing static sitemap remains unchanged. See DIRECTORY_ARCHITECTURE.md for review, rollout and rollback.

Local validation passed six category tests including 360 px Chromium and no-script navigation, twelve profile tests, 151 database assertions plus category eligibility and withdrawal checks, 95 sitemap URLs, 101 generated pages and the directory registration-entry suite. Live inventory, Supabase migration and search engine submission remain pending.

## Phases 20–27 · integration candidate

Combined the changes from #144 and #152–154 against main e08c080. The old draft DigiLocker migration 0056 collides with directory search. Use the new 0059 only after checking remote migration history. Production activation is pending. Do not apply this sequence to a database with divergent history.

- **20** Resolved the test workflow, changelog and PostgreSQL runner conflicts. Rehearsed permission revocation, reviewed categories and identity reset in a temporary PostgreSQL 17 database. The 500,000-row run measured shard distribution using generated test identifiers only.
- **21 and 26** Admin search comparisons use read-only Google OAuth after confirmed super-admin authorization. See INTEGRATIONS.md. Scheduled reporting uses separate GitHub credentials. No tracking, domain ownership or provider access is implied.
- **22** Deferred layout of sections after the advocate registration anchor. Three alternating local Lighthouse runs per version at /directory gave median performance 54 → 60, LCP 7.68 → 7.64 seconds, blocking time 831 → 525 ms, CLS 0. Accessibility and SEO scored 100. The comparison isolates the CSS change on the integrated code. No field measurement.
- **23** Run scripts/seo/category-coverage.sql privately after 0058. It counts reviewed inventory without names. Memberships overlap. Do not publish an empty category or infer coverage from test fixtures.
- **24 and 25** Added the first consultation checklist, linked it from the search guide and added private comparisons for matched India SERP exports. No observed demand, backlinks or legal review claimed.
- **27** Anonymous mobile registration check runs locally in PR checks and is configured daily on production after merge. It blocks off-site traffic and submissions. It cannot validate authentication, live profile availability, KYC, payments or email. The local network refused production HTTP requests.

### Release and rollback

Review this combined branch once. Avoid applying overlapping PR diffs a second time. Before any production change, validate migration history and rehearse 0056–0059 on staging. Check the admin function with its shared modules, permissions, inventory and optional identity provider against approved test accounts. Confirm no private documents appear in directory output. Require counsel approval for paid listings, enquiry features and publication permissions. Leave analytics, DigiLocker, reviewed search and categories disabled until their documented checks pass. Check production environment flags before deployment.

On failure disable affected flags first, revoke affected permissions and switch to a previously approved application deployment that honors withdrawals. Keep consent and revocation records intact. Do not undo database migrations automatically. Revoke OAuth grants and remove credentials if disconnecting reporting.

## Phase 28 — Directory startup fallback

Show a native introduction with the search guide and correction links during startup, including when the directory runtime cannot load. Remove it on mount and preserve keyboard navigation with the skip control. The interactive search and registration still require JavaScript. No new provider, analytics or database settings.

Three alternating local Lighthouse runs per version on /directory compared with 7777af2. Median first contentful paint improved from 2.25 s to 2.11 s. Median LCP went from 7.52 to 7.61 s, total blocking time from 434 to 522 ms and performance from 63 to 61. SEO and accessibility stayed at 100, CLS at zero. Verify startup with real mobile throttling on preview before releasing. These are local measurements only.

Rollback by reverting the Phase 28 commit to restore the noscript-only fallback. Test a blocked support.js request, navigation by Tab, search and registration after rollback.
