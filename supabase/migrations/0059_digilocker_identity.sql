-- 0059: identity check through DigiLocker / MeriPehchaan (API Setu, client id in.legalstaff).
-- The advocate signs in to DigiLocker from their application; functions/digilocker reads the Aadhaar-backed name DigiLocker
-- returns and stores only: when it was checked, that name, and a salted hash of the DigiLocker account id (so one DigiLocker
-- account can confirm only one live profile). Date of birth, gender, Aadhaar number and documents are never stored.
-- These columns are written only by the service role (the edge function); a trigger stops owners setting them themselves.

alter table public.directory_applications
  add column if not exists dl_verified_at timestamptz,
  add column if not exists dl_name text,
  add column if not exists dl_sub_hash text;
create unique index if not exists directory_dl_sub_live_idx on public.directory_applications (dl_sub_hash)
  where dl_sub_hash is not null and status <> 'rejected';

create or replace function public.directory_dl_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and (new.user_id is distinct from old.user_id or new.name is distinct from old.name
      or new.enr is distinct from old.enr or new.status = 'rejected') then
    new.dl_verified_at := null; new.dl_name := null; new.dl_sub_hash := null;
    return new;
  end if;
  if current_user in ('service_role', 'postgres', 'supabase_admin') then return new; end if;
  if tg_op = 'INSERT' then new.dl_verified_at := null; new.dl_name := null; new.dl_sub_hash := null;
  else new.dl_verified_at := old.dl_verified_at; new.dl_name := old.dl_name; new.dl_sub_hash := old.dl_sub_hash; end if;
  return new;
end $$;
drop trigger if exists directory_dl_guard on public.directory_applications;
create trigger directory_dl_guard before insert or update on public.directory_applications for each row execute function public.directory_dl_guard();

-- One-use login attempts (state + PKCE verifier), kept 15 minutes. Service role only: RLS on, no policies.
create table if not exists public.digilocker_sessions (
  state text primary key,
  application_id text not null references public.directory_applications(id) on delete cascade,
  user_id uuid not null,
  verifier text not null,
  created_at timestamptz not null default now()
);
alter table public.digilocker_sessions enable row level security;
revoke all on public.digilocker_sessions from anon, authenticated, public;

-- The advocate's own applications, now with the DigiLocker result.
drop function if exists public.directory_my_applications();
create function public.directory_my_applications() returns table (id text, name text, enr text, council text, year text, city text, email text, mobile text, details jsonb, photo text, status text, note text, created_at timestamptz, paid_at timestamptz, dl_verified_at timestamptz, dl_name text)
language sql stable security definer set search_path = '' as $$
  select a.id, a.name, a.enr, a.council, a.year, a.city, a.email, a.mobile, a.details, a.photo, a.status, a.note, a.created_at, a.paid_at, a.dl_verified_at, a.dl_name
  from public.directory_applications a where a.user_id = (select auth.uid()) order by a.created_at desc;
$$;
revoke execute on function public.directory_my_applications() from public, anon;
grant execute on function public.directory_my_applications() to authenticated;
