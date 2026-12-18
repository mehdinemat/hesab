-- Run once on a Supabase project. Access is limited to the RPC below.
create table public.hesab_spaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users,
  payload jsonb not null,
  revision integer not null default 1
);
create table public.hesab_roles (
  space uuid references public.hesab_spaces on delete cascade,
  member uuid references auth.users,
  access_role text not null check(access_role in ('admin','editor','viewer')),
  primary key(space,member)
);
alter table public.hesab_spaces enable row level security;
alter table public.hesab_roles enable row level security;
revoke all on public.hesab_spaces,public.hesab_roles from anon,authenticated;
create function public.hesab_sync(action text, room uuid default null, content jsonb default null,
 expected integer default null, person text default null, permission text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  access_level text;
  target uuid;
  s public.hesab_spaces;
begin
  if uid is null then raise exception 'Sign in required'; end if;
  if action='create' then
    insert into public.hesab_spaces(owner_id,payload) values(uid,content) returning * into s;
    return jsonb_build_object('room',s.id,'revision',s.revision);
  end if;
  select * into strict s from public.hesab_spaces where id=room for update;
  select access_role into access_level from public.hesab_roles where space=room and member=uid;
  if s.owner_id=uid then access_level:='owner'; end if;
  if access_level is null then raise exception 'Forbidden'; end if;
  if action='read' then
    return jsonb_build_object('room',room,'revision',s.revision,'payload',s.payload);
  elsif action='write' and access_level in ('owner','admin','editor') then
    if expected is distinct from s.revision then raise exception 'Revision mismatch'; end if;
    update public.hesab_spaces set payload=content,revision=revision+1 where id=room returning * into s;
    return jsonb_build_object('room',room,'revision',s.revision);
  elsif action='grant' and access_level in ('owner','admin') then
    select id into strict target from auth.users where lower(email)=lower(trim(person)) and email_confirmed_at is not null;
    if target=s.owner_id or (access_level='admin' and (permission='admin' or exists(
      select 1 from public.hesab_roles where space=room and member=target and access_role='admin')))
    then raise exception 'Forbidden'; end if;
    delete from public.hesab_roles where space=room and member=target;
    if permission<>'remove' then
      insert into public.hesab_roles values(room,target,permission);
    end if;
    return '{}'::jsonb;
  end if;
  raise exception 'Forbidden';
end;
$$;
revoke execute on function public.hesab_sync from public,anon;
grant execute on function public.hesab_sync to authenticated;
