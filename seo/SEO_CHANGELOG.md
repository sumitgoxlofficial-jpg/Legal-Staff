# Directory discovery branch

**PR #145 release scope** — Existing directory_profiles and flat verified-profile sitemap remain active. Permission ledger, migration 0056, withdrawal triggers and sharding described below belong to phase 2 only. No legal clearance or new profile inventory is implied.

2026-12-22 — Reviewed baseline 987faea. See SEO_AUDIT_REPORT for local evidence. Changes cover directory.html, index.html, generated product-tour.html, seo/build.mjs, seo/pages/tools.mjs, sitemap.xml, vercel.json, .vercelignore, api/_lib.js, api/advocate.js, api/advocates-sitemap.js, Supabase migration 0056, tests, audit scripts, Actions definitions and repository guidance.

Phase 2 release held. Require counsel, approved permission inventory, staging migration, preview QA, required checks and owner approval. Deploy database compatibility first. Test verified, unapproved, edited, revoked and deleted records with a clean cache. No production writes authorized by this change.

Rollback by restoring the last approved Vercel deployment only if it respects current permission withdrawals. Otherwise keep the profile route and sitemap disabled at the edge, retain the permission ledger, and revert the affected UI commit in a follow-up branch. Never restore public access for withdrawn profiles. Check /directory, /sign, WhatsApp routes, XML and application status after rollback.

## Phase 2 draft
Staging only. Apply 0056 and run scripts/seo/profile-preflight.sql as database owner before rollout. Any unexpected public URL blocks release. Review all losses against documented permissions and obtain explicit owner approval before cutover. Never backfill consent from payment. No production rollout in this draft.

## Phase 2 deployment
Default mode preserves the current directory_profiles RPC and flat verified sitemap. No live migration or activation in this release. After counsel approval, apply 0056 in staging, populate documented permissions, run the preflight, and set DIRECTORY_REVIEWED_SEARCH=1 in staging. Test removals and both XML routes before authorized production activation. Once activated never unset the flag or revert to legacy permissions after a withdrawal. If necessary disable public profile endpoints at the edge while fixing the reviewed path. Audit supports both XML formats.
