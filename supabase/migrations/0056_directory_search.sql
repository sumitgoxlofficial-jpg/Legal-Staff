-- Only a trusted operator may record documented permission following legal review.
-- This is independent of payment and visibility in the interactive directory.
create table if not exists public.directory_search_permissions (
  application_id text primary key references public.directory_applications(id) on delete cascade,
  consent_at timestamptz not null,
  approved_at timestamptz not null,
  revoked_at timestamptz,
  bucket text generated always as (left(md5(application_id),2)) stored
);
alter table public.directory_search_permissions enable row level security;
revoke all on public.directory_search_permissions from public, anon, authenticated;
create index if not exists directory_search_bucket on public.directory_search_permissions(bucket,application_id) where revoked_at is null;

-- Scalar JSON avoids PostgREST row truncation. Return only IDs for sitemap requests.
create or replace function public.directory_search_public(p_id text default null, p_bucket text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
 with eligible as not materialized (
  select a.id, a.name, a.city, a.details, s.bucket
  from public.directory_search_permissions s join public.directory_applications a on a.id=s.application_id
  where a.status='verified' and a.paid_at is not null and s.revoked_at is null
    and s.consent_at <= now() and s.approved_at <= now()
    and a.id ~ '^[A-Za-z0-9_-]{3,40}$'
 )
 select case
 when p_id is not null then (select jsonb_build_object('id',id,'verified',true,'name',name,'city',city,
   'details',jsonb_build_object('areas',details->'areas','courts',details->'courts','langs',details->'langs'))
   from eligible where id=p_id)
 when p_bucket is not null then (select coalesce(jsonb_agg(id order by id),'[]') from eligible where bucket=p_bucket)
 else (select coalesce(jsonb_agg(distinct bucket order by bucket),'[]') from eligible)
 end;
$$;
revoke execute on function public.directory_search_public(text,text) from public;
grant execute on function public.directory_search_public(text,text) to anon,authenticated;

-- Re-review after changes. A later return to verified must not silently restore permission.
create or replace function public.directory_search_invalidate() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.directory_search_permissions set revoked_at = now()
    where application_id = old.id and revoked_at is null;
  return new;
end $$;
revoke execute on function public.directory_search_invalidate() from public, anon, authenticated;
drop trigger if exists directory_search_invalidate on public.directory_applications;
create trigger directory_search_invalidate after update on public.directory_applications
  for each row when (old.status is distinct from new.status or old.paid_at is distinct from new.paid_at
    or old.details is distinct from new.details or old.name is distinct from new.name
    or old.city is distinct from new.city or old.enr is distinct from new.enr
    or old.council is distinct from new.council or old.year is distinct from new.year)
  execute function public.directory_search_invalidate();
