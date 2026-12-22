# Legal Staff directory implementation report

**PR #145 release scope** — Existing directory_profiles and flat verified-profile sitemap remain active. Permission ledger, migration 0056, withdrawal triggers and sharding described below belong to phase 2 only. No legal clearance or new profile inventory is implied.

Source baseline 987faea. Local evidence only. Scope includes every static URL in sitemap.xml and the public HTML browser suite. Live HTTP, DNS, external links, individual records, search results, schema validation services and production logs could not be verified. Proxy CONNECT returned 403 for legalstaff.in and the Vercel connector could not access this domain.

| Priority | Evidence | Branch status |
|---|---|---|
| P0 | vercel.json defined rewrites twice. Standard JSON retained only product-tour. | Merged all routes and reject duplicate keys. Verify actual routing on preview, including WhatsApp. |
| P0 | Profile HTML redirected users by user agent. Public profile and sitemap RPC fetched full lists including photos and cached stale responses. Verification alone was used for indexing. | Removed redirect, added ProfilePage, Person, breadcrumbs, permission checks, restricted fields, targeted RPC, no-store, automatic revocation, nonempty shard discovery. Production migration and consent review blocked. |
| P1 | One registration step and benefits copy contradicted migration 0047. Comparison table had a literal backreference and missing cell. | Replaced with price, publication and visibility terms. No paid acquisition campaign. Existing contact, review and commercial flows need counsel. |
| P1 | Missing language on homepage and directory. Fixed sample dates in tool pages drifted on regeneration. Robots generator omitted sign restrictions. No static inbound tour link. | Fixed language, dated sample reproducibility, generator and homepage links. Refreshed tour shell. Removed generic fallback lastmod dates. |
| P1 | Directory had no collection markup, static state shortcuts, blocking scripts and weak fallback. | Added metadata, visible verification help, noscript content, consent-gated event hooks, deferred scripts, poster preload, data-driven shortcuts and all-court picker. |
| P2 | Lack of connected reporting, verified coverage and search consent. | No live dashboard, category rollout, paid promotions or measured search improvements. See INTEGRATIONS, INDEXING_REPORT and NEXT_ACTIONS. |

## Verification
Local static audit covered 94 URLs and 98 link paths. Zero detected duplicate titles, missing descriptions, bad canonicals, missing alt attributes, broken local paths, orphan sitemap URLs or JSON-LD syntax errors after fixes. Two external hosts referenced by static anchors were not validated. Only rendered tests establish interactive headings. Official rich result eligibility remains unknown. Local Chromium desktop and phone suite passed 309 checks including sitemap and 404 checks. Mobile interaction test passed with analytics off and opt-in, search, registration entry and JavaScript disabled. Profile tests 7/7, directory photos 4/4, pricing 8/8, generated output 100/100, PostgreSQL hardening 151/151 plus migration assertions. No real payment, live document upload or OAuth transaction performed.

| Lighthouse 12.8.2 mobile, local Chromium | Baseline | Branch |
|---|---:|---:|
| SEO | 100 | 100 |
| Accessibility | 93 | 100 |
| Performance | 48 | 59 |
| LCP | 7.84 s | 7.18 s |
| Total blocking time | 613 ms | 412 ms |
| CLS | 0 | 0 |

Single simulated runs on a local Python server, without production compression, CDN or verified third-party access. These are directional measurements. INP and field performance are unavailable. LCP and performance remain below target. Profile video poster paint, main-thread template work and unused JavaScript next. Preserve graphics and test with reduced motion.

## Operations
Workflow definitions provide a PR gate and daily checks of the static production sitemap, robots, page metadata, internal paths against checkout, registration markup and one rotating profile URL if available. Weekly and monthly checklists require owner data. No proof of an active schedule, branch protection or deployment. Check the PR file list for exact paths. 73 keyword hypotheses and 20 editorial slots are planning inputs, with volumes, rankings and reviewer dates left blank. The five workstreams, competitive research limitations, legal release conditions and day-by-day priorities are in the companion files.
