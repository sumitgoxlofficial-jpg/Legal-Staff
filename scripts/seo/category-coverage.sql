-- psql, read only. Keep the output private. No applicant identifiers or names.
\set ON_ERROR_STOP on
begin isolation level repeatable read read only;
with eligible as (
  select kind, slug, count(*) as profiles
  from public.directory_category_eligible group by kind, slug
)
select kinds.kind, count(c.slug) as configured,
  count(c.slug) filter (where c.reviewed_at is null or c.reviewed_at > now()) as awaiting_review,
  count(e.slug) as eligible_pages,
  coalesce(sum(e.profiles),0) as memberships,
  coalesce(sum(ceil(e.profiles / 20.0)),0) as pages_including_pagination
from (values ('state'), ('district'), ('city'), ('court'), ('practice')) kinds(kind)
left join public.directory_categories c using(kind)
left join eligible e on e.kind=c.kind and e.slug=c.slug
group by kinds.kind order by kinds.kind;

select slug as state_or_ut, count(*) as eligible_profiles
from public.directory_category_eligible where kind='state'
group by slug order by count(*) desc, slug;
rollback;
