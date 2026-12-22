-- Run as database owner on staging after 0056. Outputs counts only.
-- A nonzero withdrawal count requires explicit review before deployment.
with listed as (
  select a.id from public.directory_applications a
  where a.status='verified' and a.paid_at is not null
), approved as (
  select id.value as id
  from jsonb_array_elements_text(public.directory_search_public()) as bucket
  cross join lateral jsonb_array_elements_text(public.directory_search_public(null,bucket.value)) as id
)
select count(l.id) as currently_listed, count(p.id) as approved_for_search,
       count(*) filter (where p.id is null) as would_lose_public_url,
       count(*) filter (where l.id is null) as unexpected_public_urls
from listed l full join approved p using (id);
