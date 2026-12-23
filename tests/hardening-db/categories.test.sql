\set ON_ERROR_STOP on
begin;
update public.directory_applications set status='verified', paid_at=now() where id='APP-A1';
insert into public.directory_search_permissions(application_id,consent_at,approved_at) values ('APP-A1',now(),now());
insert into public.directory_categories(kind,slug,label,guidance)
select k,slug,slug,repeat('Internal test guidance only ',4)||slug
from (values ('state','delhi'),('city','delhi-city'),('district','new-delhi'),('court','delhi-high-court'),('practice','criminal-law')) v(k,slug);
do $$ begin
 if public.directory_category_public() <> '[]' then raise exception 'empty category'; end if;
end $$;
insert into public.directory_category_members select kind,slug,'APP-A1',now() from public.directory_categories;
do $$ begin
 if public.directory_category_public() <> '[]' then raise exception 'unreviewed category'; end if;
end $$;
update public.directory_categories set reviewed_at=now();
set local role anon;
do $$ begin
 if has_table_privilege('anon','public.directory_category_members','SELECT')
   or has_table_privilege('authenticated','public.directory_category_eligible','SELECT')
 then raise exception 'private membership accessible'; end if;
 if jsonb_array_length(public.directory_category_public()) <> 5 then raise exception 'category inventory'; end if;
 if public.directory_category_public('state','delhi')#>>'{items,0,id}' is distinct from 'APP-A1'
 or public.directory_category_public('state','delhi',2) is not null then raise exception 'category pagination'; end if;
end $$;
reset role;
update public.directory_categories set guidance=guidance||' revision' where kind='city';
do $$ begin
 if public.directory_category_public('city','delhi-city') is not null then raise exception 'unreviewed edit'; end if;
end $$;
update public.directory_search_permissions set revoked_at=now();
update public.directory_search_permissions set revoked_at=null;
do $$ begin
 if public.directory_category_public() <> '[]' or exists(select from public.directory_category_members)
 then raise exception 'membership restored after withdrawal'; end if;
end $$;
rollback;
\echo 'Category approval and withdrawal checks passed'
