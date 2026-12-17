begin;
create table if not exists public.family_entries (
 id text primary key check(length(id) between 1 and 100),
 date date not null,
 name text not null check(length(trim(name)) between 1 and 40),
 status text,
 title text,
 time text,
 notes text check(length(notes)<=500),
 place text check(length(place)<=200),
 constraint entry_type check(
 (status is null and title is not null and length(trim(title)) between 1 and 90 and position('/' in id)=0)
 or (status is not null and status in ('Free','Busy','Maybe') and position('/' in id)>0))
);
alter table public.family_entries enable row level security;
revoke all on public.family_entries from public,anon,authenticated;
grant select,insert,update,delete on public.family_entries to authenticated;
drop policy if exists family_only on public.family_entries;
create policy family_only on public.family_entries to authenticated
 using ((auth.jwt()->'app_metadata'->>'family')='member')
 with check ((auth.jwt()->'app_metadata'->>'family')='member');
commit;
-- After creating each account in Authentication, run separately with the actual address:
-- update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}') || '{"family":"member"}'::jsonb where email='REPLACE_ME';

