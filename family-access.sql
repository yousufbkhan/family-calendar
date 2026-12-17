alter table public.family_entries add column if not exists participants text check (length(participants)<=500);
create table public.family_access (
 user_id uuid primary key references auth.users(id) on delete cascade,
 is_owner boolean not null default false
);
alter table public.family_access enable row level security;
revoke all on public.family_access from public,anon,authenticated;
grant select on public.family_access to authenticated;
grant select,insert,delete on public.family_access to service_role;
create policy own_access on public.family_access for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists family_only on public.family_entries;
create policy family_only on public.family_entries to authenticated
 using ((select exists(select 1 from public.family_access)))
 with check ((select exists(select 1 from public.family_access)));
create function public.manage_family(operation text default 'list', address text default '')
returns table(member_email text, owner boolean)
language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if not exists(select 1 from public.family_access where user_id=auth.uid() and is_owner) then
  raise exception 'Owner access required' using errcode='42501';
 end if;
 if operation in ('add','remove') then
  select id into target from auth.users where lower(email)=lower(trim(address)) and (email_confirmed_at is not null or operation='remove');
  if target is null then raise exception 'No confirmed account found. Create an account first.'; end if;
  if operation='add' then
   insert into public.family_access(user_id) values(target) on conflict do nothing;
  else
   delete from public.family_access where user_id=target and not is_owner;
   if not found then raise exception 'Cannot remove this account.'; end if;
  end if;
 end if;
 return query select u.email::text,a.is_owner from public.family_access a join auth.users u on u.id=a.user_id order by a.is_owner desc,u.email;
end $$;
revoke all on function public.manage_family(text,text) from public,anon;
grant execute on function public.manage_family(text,text) to authenticated;