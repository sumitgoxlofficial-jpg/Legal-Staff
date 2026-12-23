-- Requires 0056. No grants of search permission, backfills or mode changes.
-- Both lookup and sitemap read the same private eligibility relation.
create or replace view public.directory_search_eligible with (security_invoker = true) as
select a.id, s.bucket
from public.directory_search_permissions s
join public.directory_applications a on a.id = s.application_id
where a.status = 'verified' and a.paid_at is not null
  and s.revoked_at is null and s.consent_at <= s.approved_at
  and s.approved_at <= now() and isfinite(s.consent_at)
  and a.id ~ '^[A-Za-z0-9_-]{3,40}$';
revoke all on public.directory_search_eligible from public, anon, authenticated;

-- A transfer of ownership must not transfer the previous person's permission.
drop trigger if exists directory_search_owner_change on public.directory_applications;
create trigger directory_search_owner_change after update on public.directory_applications
  for each row when (old.user_id is distinct from new.user_id)
  execute function public.directory_search_invalidate();

create or replace function public.directory_search_public(p_id text default null, p_bucket text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if p_id is not null then
    if p_bucket is not null or p_id !~ '^[A-Za-z0-9_-]{3,40}$' then return null; end if;
    return (
      select jsonb_build_object('id', a.id, 'verified', true, 'name', a.name, 'city', a.city,
        'details', jsonb_build_object('areas', a.details->'areas',
          'courts', a.details->'courts', 'langs', a.details->'langs'))
      from public.directory_search_eligible e
      join public.directory_applications a using (id)
      where e.id = p_id
    );
  end if;
  if p_bucket is not null then
    if p_bucket !~ '^[0-9a-f]{2}$' then return '[]'::jsonb; end if;
    -- One extra row lets the API reject an oversized shard without truncating it.
    return (select coalesce(jsonb_agg(id order by id), '[]'::jsonb)
      from (select id from public.directory_search_eligible
            where bucket = p_bucket order by id limit 40001) bounded);
  end if;
  return (select coalesce(jsonb_agg(bucket order by bucket), '[]'::jsonb)
    from (select distinct bucket from public.directory_search_eligible) occupied);
end $$;
revoke execute on function public.directory_search_public(text,text) from public;
grant execute on function public.directory_search_public(text,text) to anon, authenticated;
