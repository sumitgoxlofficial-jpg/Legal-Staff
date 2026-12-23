-- Owner-only staging check after 0057. One consistent snapshot, no profile exports.
-- Counts are database eligibility, not measurements of indexed URLs.
with reviewed as materialized (
  select id,bucket from public.directory_search_eligible
), buckets as (
  select bucket,count(*) as size from reviewed group by bucket
), inventory as (
  select a.id, r.id is not null as eligible,
    case when s.application_id is null then 'missing'
         when s.revoked_at is not null then 'revoked'
         when not isfinite(s.consent_at) or s.consent_at > s.approved_at or s.approved_at > now()
           then 'dates'
         when r.id is null then 'invalid_id'
         else 'approved' end as reason
  from public.directory_applications a
  left join public.directory_search_permissions s on s.application_id = a.id
  left join reviewed r on r.id = a.id
  where a.status = 'verified' and a.paid_at is not null
)
select count(*) as currently_listed,
       count(*) filter (where eligible) as approved_for_search,
       count(*) filter (where not eligible) as would_lose_public_url,
       (select count(*) from reviewed) - count(*) filter (where eligible) as unexpected_public_urls,
       count(*) filter (where reason='missing') as missing_permission,
       count(*) filter (where reason='revoked') as revoked,
       count(*) filter (where reason='dates') as invalid_dates,
       count(*) filter (where reason='invalid_id') as invalid_id,
       (select count(*) from buckets) as occupied_shards,
       (select coalesce(max(size),0) from buckets) as largest_shard,
       (select count(*) from buckets where size > 40000) as oversized_shards
from inventory;
