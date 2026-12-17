create table public.family_colors (
 name_key text primary key check(length(name_key) between 1 and 40 and name_key=lower(trim(name_key))),
 hex text not null check(hex ~ '^#[0-9a-fA-F]{6}$')
);
alter table public.family_colors enable row level security;
revoke all on public.family_colors from anon,authenticated,public;
grant select,insert,update on public.family_colors to authenticated;
create policy member_colors on public.family_colors for all to authenticated
 using ((select exists(select 1 from public.family_access)))
 with check ((select exists(select 1 from public.family_access)));