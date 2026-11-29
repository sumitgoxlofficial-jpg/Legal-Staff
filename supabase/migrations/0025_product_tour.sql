-- Legal Staff — Product Tour (video learning centre on the landing page and /product-tour).
-- Public visitors can read PUBLISHED episodes only. Every write goes through functions/admin (service role, Super Admin
-- check on every call); no browser role has insert, update or delete rights on the table or on the bucket.

create table if not exists public.product_tour_videos (
  id uuid primary key default gen_random_uuid(),
  episode_number integer not null check (episode_number between 1 and 999),
  title text not null check (length(trim(title)) between 3 and 140),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 80),
  description text not null default '' check (length(description) <= 1000),
  category text not null check (length(trim(category)) between 2 and 60),
  series_name text not null default '' check (length(series_name) <= 120),
  thumbnail_url text not null default '' check (thumbnail_url = '' or thumbnail_url ~ '^https://'),
  video_url text not null default '' check (video_url = '' or video_url ~ '^https://'),
  duration_seconds integer check (duration_seconds is null or duration_seconds between 1 and 14400),
  language text not null default 'Hinglish' check (length(language) between 2 and 30),
  subtitles_url text not null default '' check (subtitles_url = '' or subtitles_url ~ '^https://'),
  subtitles_hi_url text not null default '' check (subtitles_hi_url = '' or subtitles_hi_url ~ '^https://'),
  is_featured boolean not null default false,
  is_published boolean not null default false,
  display_order integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_tour_videos_episode_key unique (episode_number),
  constraint product_tour_videos_slug_key unique (slug),
  -- a row can only be public when it has a real video, a thumbnail and a duration
  constraint product_tour_videos_publishable check (not is_published or (video_url <> '' and thumbnail_url <> '' and duration_seconds is not null))
);
create index if not exists product_tour_videos_public_idx on public.product_tour_videos (display_order, episode_number) where is_published;
create index if not exists product_tour_videos_category_idx on public.product_tour_videos (category);

create or replace function public.product_tour_touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if new.is_published and (tg_op = 'INSERT' or not old.is_published) and new.published_at is null then new.published_at := now(); end if;
  if not new.is_published then new.published_at := null; end if;
  return new;
end $$;
drop trigger if exists product_tour_touch on public.product_tour_videos;
create trigger product_tour_touch before insert or update on public.product_tour_videos for each row execute function public.product_tour_touch();

alter table public.product_tour_videos enable row level security;
drop policy if exists product_tour_public_read on public.product_tour_videos;
create policy product_tour_public_read on public.product_tour_videos for select to anon, authenticated using (is_published);
-- no insert / update / delete policies: only the service role (functions/admin) can write.
revoke insert, update, delete, truncate on public.product_tour_videos from anon, authenticated;

-- Public bucket for tutorial media. Objects are readable by URL (they are marketing videos); listing is not allowed
-- (no select policy) and nothing can be written by browser roles: uploads use signed upload URLs issued by functions/admin.
-- Size limit: Supabase caps a single object at 50 MB on the free plan (up to 5 GB on paid plans); the bucket limit below
-- is the most we would accept, the plan limit still applies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-tour', 'product-tour', true, 209715200, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'text/vtt'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
