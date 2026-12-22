-- Requires 0057. No category or profile is published by this migration.
create table if not exists public.directory_categories (
  kind text not null check (kind in ('state','district','city','court','practice')),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=100),
  label text not null check (length(trim(label)) between 2 and 120),
  guidance text not null unique check (length(trim(guidance)) between 80 and 1500),
  reviewed_at timestamptz,
  primary key(kind,slug),
  unique(kind,label),
  check (kind <> 'state' or slug in (
    'andhra-pradesh','arunachal-pradesh','assam','bihar','chhattisgarh','goa','gujarat',
    'haryana','himachal-pradesh','jharkhand','karnataka','kerala','madhya-pradesh',
    'maharashtra','manipur','meghalaya','mizoram','nagaland','odisha','punjab',
    'rajasthan','sikkim','tamil-nadu','telangana','tripura','uttar-pradesh','uttarakhand',
    'west-bengal','andaman-and-nicobar-islands','chandigarh',
    'dadra-and-nagar-haveli-and-daman-and-diu','delhi','jammu-and-kashmir',
    'ladakh','lakshadweep','puducherry'))
);
create table if not exists public.directory_category_members (
  kind text not null, slug text not null,
  application_id text not null references public.directory_search_permissions(application_id) on delete cascade,
  reviewed_at timestamptz not null,
  primary key(kind,slug,application_id),
  foreign key(kind,slug) references public.directory_categories(kind,slug) on delete cascade
);
create index if not exists directory_category_member_id on public.directory_category_members(application_id);
alter table public.directory_categories enable row level security;
alter table public.directory_category_members enable row level security;
revoke all on public.directory_categories, public.directory_category_members from public,anon,authenticated;

-- Keep category review separate from profile approval and council membership.
create or replace function public.directory_category_reset() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_table_name='directory_categories' then
    new.reviewed_at := null;
    if new.label is distinct from old.label then
      delete from public.directory_category_members where kind=old.kind and slug=old.slug;
    end if;
  else
    delete from public.directory_category_members where application_id=old.application_id;
  end if;
  return new;
end $$;
revoke execute on function public.directory_category_reset() from public,anon,authenticated;
drop trigger if exists directory_category_update on public.directory_categories;
create trigger directory_category_update before update on public.directory_categories
 for each row when (new.label is distinct from old.label or new.guidance is distinct from old.guidance)
 execute function public.directory_category_reset();
drop trigger if exists directory_category_withdraw on public.directory_search_permissions;
create trigger directory_category_withdraw after update on public.directory_search_permissions
 for each row when (new.revoked_at is distinct from old.revoked_at or new.approved_at is distinct from old.approved_at
 or new.consent_at is distinct from old.consent_at) execute function public.directory_category_reset();

create or replace view public.directory_category_eligible with (security_invoker=true) as
 select c.kind,c.slug,c.label,c.guidance,e.id,a.name
 from public.directory_categories c
 join public.directory_category_members m using(kind,slug)
 join public.directory_search_eligible e on e.id=m.application_id
 join public.directory_search_permissions s on s.application_id=e.id
 join public.directory_applications a on a.id=e.id
 where c.reviewed_at <= now() and isfinite(c.reviewed_at)
 and m.reviewed_at between s.approved_at and now();
revoke all on public.directory_category_eligible from public,anon,authenticated;

create or replace function public.directory_category_public(
 p_kind text default null, p_slug text default null, p_page integer default 1)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if p_page is null or p_page not between 1 and 25000 then return null; end if;
 if p_kind is null and p_slug is null and p_page=1 then
   return (select coalesce(jsonb_agg(to_jsonb(groups) order by kind,label),'[]'::jsonb)
     from (select distinct kind,slug,label from public.directory_category_eligible order by kind,label limit 10001) groups);
 end if;
 return (select jsonb_build_object('label', min(label),'guidance',min(guidance),
    'items',jsonb_agg(jsonb_build_object('id',id,'name',name) order by lower(name),id))
    from (select id,name,label,guidance from public.directory_category_eligible
          where kind=p_kind and slug=p_slug order by lower(name),id
          limit 21 offset (p_page-1)*20) batch having count(*)>0);
end $$;
revoke execute on function public.directory_category_public(text,text,integer) from public;
grant execute on function public.directory_category_public(text,text,integer) to anon,authenticated;
