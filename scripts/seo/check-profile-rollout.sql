-- psql only, via a private operator connection. No profile values in output.
-- Conservative check before first activation. A pass is not authorization.
\set ON_ERROR_STOP on
begin isolation level repeatable read read only;
\ir profile-preflight.sql
do $$
declare
  eligible_count bigint;
  listed_count bigint;
  discrepancy_count bigint;
begin
  select count(*) into eligible_count from public.directory_search_eligible;
  select count(*) into listed_count from public.directory_applications
    where status='verified' and paid_at is not null;
  if eligible_count = 0 then raise exception 'Blocked: no eligible public profiles'; end if;
  if listed_count <> eligible_count then raise exception 'Blocked: review potential URL removals'; end if;
  if exists (select bucket from public.directory_search_eligible group by bucket having count(*) > 40000)
    then raise exception 'Blocked: split oversized shards before rollout'; end if;
  -- Check the actual public RPC against the private eligibility set.
  with entries as (
    select shard.value as bucket, member.value as id
    from jsonb_array_elements_text(public.directory_search_public()) shard
    cross join lateral jsonb_array_elements_text(public.directory_search_public(null,shard.value)) member
  )
  select count(*) into discrepancy_count from (
    (select bucket,id from entries except all select bucket,id from public.directory_search_eligible)
    union all
    (select bucket,id from public.directory_search_eligible except all select bucket,id from entries)
  ) discrepancies;
  if discrepancy_count <> 0 then raise exception 'Blocked: sitemap and approval inventory differ'; end if;
end $$;
rollback;
