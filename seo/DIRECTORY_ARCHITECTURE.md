# Publication boundaries

**PR #145 release scope** — Existing directory_profiles and flat verified-profile sitemap remain active. Permission ledger, migration 0056, withdrawal triggers and sharding described below belong to phase 2 only. No legal clearance or new profile inventory is implied.

Keep /directory as the national collection. Browser filters and hash states share the canonical. SSR /advocate/:id is stable. The interactive directory still uses directory_profiles_lite and bounded photo batches. Its council-derived regions cannot establish residence, district coverage or practice location. Never assign a shared council to a single state for SEO.

Migration 0056 is additive. Check production migration history before applying. The scoped public RPC returns one approved projection, occupied buckets, or IDs for one bucket. The legacy sitemap URL points to nonempty shards split by the first byte of a digest of the stable ID. With 500,000 hypothetical eligible IDs the mean would be about 1,953 per shard. No load test is implied. Reject oversized responses. Withdrawals bypass shared caches. Monitor RPC latency, rate limit at the edge before scale and retain the existing duplicate enrolment constraint. Use cursor pagination by sort key and ID before scaling the existing client search beyond the database API row limit.

For future categories use /directory/{state,district,city,court,practice}/slug. Use official state and UT identifiers for all 36 regions, district IDs for ambiguous cities, court identifiers and a reviewed practice taxonomy. Require documented practice location, approved real inventory, original local guidance, filters, canonical, breadcrumb, linked profiles and review date before adding a route. Serve no empty facets. Prioritize Jharkhand, Bihar, Delhi NCR, Uttar Pradesh, Maharashtra, Karnataka, West Bengal, Odisha, Rajasthan, Madhya Pradesh, Gujarat, Telangana and Tamil Nadu. No inventory was assumed.

## Phase 9 — reviewed profile activation

This section supersedes earlier 0056-only rollout instructions. No production permissions are created by migration 0057. Existing interactive discovery and payment logic are separate. The default public route still uses the legacy paid and verified rules. PostgREST now receives a single-ID filter and one-row limit for profile reads, and selects only id and verified for the legacy sitemap. This reduces response size. The legacy SQL function can still scan the table internally and the flat map remains subject to the PostgREST row cap. Only reviewed mode provides sharding and the permission checks below.

1. Confirm the target Supabase project and migration history privately. Apply 0056 then 0057 in staging on PostgreSQL 15+. Test as both anonymous and authenticated users. They can use the public lookup function but cannot read the underlying permission ledger or eligibility view.
2. Require qualified review and individual evidence of consent for the displayed fields. Keep evidence private. Review name, city, practice areas, court and language fields for sensitive free text before authorizing. Do not infer consent from verification, fees or existing visibility. The approval time must be on or after consent. Future, revoked, unpaid and unverified records are ineligible. Re-review ownership transfers and profile changes. Never clear a withdrawal just to pass a check.
3. Run scripts/seo/profile-preflight.sql as an authorized operator for aggregate counts. For a conservative first activation run the following from the repository root with a private psql service configured for staging.

       PGSERVICE=legalstaff_staging psql -X -f scripts/seo/check-profile-rollout.sql

   The read-only check uses a single snapshot. It stops on empty approval inventory, possible URL losses, oversized shards or differences between actual sitemap IDs and eligible IDs. A nonzero removal count requires a separate, documented rollout decision. The check cannot establish legal compliance. After activation, valid withdrawals must take effect immediately even when the counts differ.
4. In a staging deployment only, set DIRECTORY_REVIEWED_SEARCH=1. Check 200 and canonical metadata for approved profiles, 404 for withdrawn and missing profiles, 503 on database failure, and verify XML counts. Rehearse account transfer, edits, verification reversal, deletion and cache expiry. Repeat checks on the correct production database before separately authorized activation.
5. For an emergency pause set DIRECTORY_REVIEWED_SEARCH=hold and redeploy the API. Profile pages and maps return uncached 503 with Retry-After. Invalid values also fail closed. Unset or 0 selects legacy mode. Never revert to legacy after reviewed activation or permission withdrawal. Keep the ledger and withdrawal triggers intact during rollback.

### Local capacity evidence
PostgreSQL grouped numeric test identifiers by the same first-byte rule. No profiles were inserted for this exercise.

| Identifiers | Occupied shards | Largest shard |
|---:|---:|---:|
| 1,000 | 250 | 10 |
| 10,000 | 256 | 57 |
| 50,000 | 256 | 241 |
| 100,000 | 256 | 455 |
| 500,000 | 256 | 2,068 |

The handler rejects duplicate IDs and shards over 40,000 entries. The SQL returns at most 40,001 IDs per bucket so overflow cannot silently publish a partial list. This exercise measures distribution only. Query latency, concurrency and actual inventory need staging measurements.

## Phase 10 — reviewed category pages

Requires Phase 9 and migration 0058. The release creates no categories, memberships or permissions. All routes below return 404 until both server switches are enabled and eligible data exists.

| Public route | Scope |
|---|---|
| /directory/browse | All nonempty, approved categories |
| /directory/state/{slug} | 28 states and 8 union territories supported by the migration |
| /directory/district/{slug} | District of practice, qualified by state when ambiguous |
| /directory/city/{slug} | City of practice |
| /directory/court/{slug} | A specific court or tribunal |
| /directory/practice/{slug} | A reviewed practice area |
| /directory-sitemap.xml | Browse hub and first page of each eligible category |

Use stable lowercase ASCII slugs. Disambiguate city and district names using the parent region in the slug and visible label. A State Bar Council can represent several regions. Never infer practice location from its name. No automatic matching by city strings or registration address. Require an explicit, reviewed membership for each category, including state. No inheritance from a court or city.

### Staging workflow
1. Complete the Phase 9 checks. Apply 0058 on an isolated staging database. The two tables and the eligibility view are private. The read RPC is executable by public clients, so only enter approved public data even while the Vercel route switch is off.
2. A trusted operator creates a directory_categories row with kind, slug, label and original guidance about local coverage, jurisdiction or practice. Leave reviewed_at null for drafts. Verify the geographic source, obtain relevant legal review, and keep the evidence outside the public fields. Set reviewed_at only after approval. Edits to the label or guidance clear review. Renaming the label removes mappings.
3. For each independently confirmed association, record kind, slug, application_id and actual review timestamp in directory_category_members. Permission for the specific professional information must already exist. Approval changes or withdrawals remove the associations. Never backdate or bulk-approve. Check counts privately with the following query.

       select kind, count(distinct slug) as pages, count(*) as memberships
       from public.directory_category_eligible group by kind order by kind;

4. Set DIRECTORY_REVIEWED_SEARCH=1 and DIRECTORY_CATEGORIES=1 in staging only. Test both nonempty and withdrawn routes, canonical URLs, absence of private data, 20-item alphabetical pagination and the XML endpoint. Confirm no unintended exposure through the public RPC. Retain existing profile URLs. Use the filter to narrow the visible page locally. Further pages are noindex, follow. Capacity guards reject directories above 10,000 categories and page numbers above 25,000. Benchmark realistic database workloads before large-scale rollout.
5. After release authorization and successful production inventory checks, enable the server settings. Set LS_CONFIG.directoryCategories to true only when /directory/browse has useful live content. Submit the separate category sitemap through the verified webmaster accounts. Phase 7 submissions remain restricted to the static sitemap and the existing two IndexNow URLs.
6. To pause category routes, turn off the browse link and DIRECTORY_CATEGORIES. For data withdrawal, revoke the relevant permissions or remove the mapping in the database immediately. Disabling routes alone does not remove public RPC data. Preserve the Phase 9 permission controls.
