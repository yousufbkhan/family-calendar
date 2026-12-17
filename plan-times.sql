alter table public.family_entries add column end_time text;
alter table public.family_entries add constraint valid_end_time check(
 nullif(end_time,'') is null or (status is null and time is not null and time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and end_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and (end_time='00:00' or end_time>time))
);
create table public.family_aliases(alias text primary key, display_name text not null);
alter table public.family_aliases enable row level security;
revoke all on public.family_aliases from anon,authenticated,public;
grant select on public.family_aliases to authenticated;
create policy family_read on public.family_aliases for select to authenticated using ((select exists(select 1 from public.family_access)));