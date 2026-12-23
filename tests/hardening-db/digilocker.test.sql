begin;
do $$
declare target text;
begin
  if has_table_privilege('authenticated', 'public.digilocker_sessions', 'select')
      or has_table_privilege('anon', 'public.digilocker_sessions', 'select') then
    raise exception 'Session data must be private';
  end if;
  select id into strict target from public.directory_applications where status <> 'rejected' limit 1;
  update public.directory_applications set dl_verified_at=now(), dl_sub_hash='test', dl_name=name where id=target;
  if not exists (select from public.directory_applications where id=target and dl_verified_at is not null) then
    raise exception 'Unable to record check';
  end if;
  update public.directory_applications set name=name || ' Updated' where id=target;
  if exists (select from public.directory_applications where id=target and
      (dl_verified_at is not null or dl_sub_hash is not null or dl_name is not null)) then
    raise exception 'Stale identity after name change';
  end if;
end $$;
rollback;
