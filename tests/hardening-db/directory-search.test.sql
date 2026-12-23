\set ON_ERROR_STOP 1
begin;
-- Reuse the existing private test fixture without creating any public records.
update public.directory_applications set status='verified', paid_at=now() where id='APP-A1';
insert into public.directory_search_permissions(application_id,consent_at,approved_at)
values ('APP-A1',now(),now()-interval '1 day');

do $$
declare
  role_name text;
begin
  foreach role_name in array array['anon','authenticated'] loop
    if has_table_privilege(role_name,'public.directory_search_eligible','SELECT')
      or has_table_privilege(role_name,'public.directory_search_permissions','SELECT,INSERT,UPDATE,DELETE')
    then raise exception 'permission internals are accessible'; end if;
  end loop;
  if public.directory_search_public('APP-A1') is not null
     or public.directory_search_public() <> '[]' then raise exception 'approval predates consent'; end if;
  update public.directory_search_permissions set approved_at=now()+interval '1 day' where application_id='APP-A1';
  if public.directory_search_public('APP-A1') is not null then raise exception 'future approval'; end if;
  update public.directory_search_permissions set approved_at=now() where application_id='APP-A1';
end $$;

set local role anon;
do $$
declare
  shard text := left(md5('APP-A1'),2);
  result jsonb := public.directory_search_public('APP-A1');
begin
  if result->>'id' is distinct from 'APP-A1' or result - array['id','verified','name','city','details'] <> '{}'
    or (result->'details') - array['areas','courts','langs'] <> '{}'
  then raise exception 'public field projection'; end if;
  if public.directory_search_public() <> jsonb_build_array(shard)
    or public.directory_search_public(null,shard) <> '["APP-A1"]' then raise exception 'sitemap mismatch'; end if;
  if public.directory_search_public('APP-A1',shard) is not null
    or public.directory_search_public(null,'invalid') <> '[]' then raise exception 'ambiguous request'; end if;
end $$;
reset role;
savepoint approved;
update public.directory_applications set user_id=:B where id='APP-A1';
do $$ begin
  if public.directory_search_public('APP-A1') is not null or public.directory_search_public() <> '[]'
    then raise exception 'owner change failed to revoke'; end if;
end $$;
rollback to approved;
update public.directory_applications set paid_at=null where id='APP-A1';
update public.directory_applications set paid_at=now() where id='APP-A1';
do $$ begin
  if public.directory_search_public('APP-A1') is not null then raise exception 'payment restored permission'; end if;
end $$;
rollback to approved;
update public.directory_applications set details=details || '{"langs":"changed"}' where id='APP-A1';
do $$ begin
  if public.directory_search_public('APP-A1') is not null then raise exception 'edit failed to revoke'; end if;
end $$;
rollback to approved;
delete from public.directory_applications where id='APP-A1';
do $$ begin
  if exists(select from public.directory_search_permissions where application_id='APP-A1')
     or public.directory_search_public() <> '[]' then raise exception 'deleted profile retained'; end if;
end $$;
rollback;
\echo 'Profile eligibility and revocation checks passed'

-- Distribution only. No profiles, names or contact data are generated or inserted.
with samples as (
  select n,left(md5('capacity-' || n::text),2) as bucket from generate_series(1,500000) n
), sizes as (
  select total,bucket,count(*) as size
  from samples cross join (values (1000),(10000),(50000),(100000),(500000)) scenario(total)
  where n <= total group by total,bucket
)
select total,count(*) as occupied,max(size) as largest,sum(size) as accounted
from sizes group by total order by total;
