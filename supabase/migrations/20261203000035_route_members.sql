-- Gezgin — editing a route together (owner decision 2026-12-03): the owner invites mutual followers; those who
-- accept can edit stops, checklist, budget and notes. Only the owner deletes the route and invites / removes
-- people. Changes reach the others live (Realtime on the route tables, RLS applies).

alter type public.notification_type add value if not exists 'route_invite';
alter type public.notification_type add value if not exists 'route_invite_accepted';

create table public.route_members (
  route_id uuid not null references public.routes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'invited' check (status in ('invited', 'accepted')),
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  primary key (route_id, user_id)
);
create index route_members_user_idx on public.route_members (user_id, status);
alter table public.route_members enable row level security;
revoke all on public.route_members from anon, authenticated;

-- Owner or an accepted member (the one rule for every route edit).
create or replace function private.can_edit_route(p_route uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.routes r where r.id = p_route and r.owner_id = auth.uid())
      or exists (select 1 from public.route_members m where m.route_id = p_route and m.user_id = auth.uid() and m.status = 'accepted');
$$;

-- Members read the route and its stops too.
create policy routes_members on public.routes for select to authenticated using (private.can_edit_route(id));
create policy route_stops_members on public.route_stops for select to authenticated using (private.can_edit_route(route_id));

-- save_route: members may edit an existing route (creating stays the caller's own route).
create or replace function public.save_route(
  p_id uuid, p_title text, p_mode public.route_mode, p_starts_on date, p_ends_on date, p_notes text, p_stops jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid := p_id;
  s jsonb;
  i integer := 0;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(coalesce(p_stops, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_stops, '[]'::jsonb)) > 100 then
    raise exception 'at most 100 stops' using errcode = 'check_violation';
  end if;
  if rid is null then
    perform private.check_rate_limit('save_route', 50, interval '24 hours');
    insert into public.routes (owner_id, title, mode, starts_on, ends_on, notes)
    values (auth.uid(), btrim(p_title), p_mode, p_starts_on, p_ends_on, btrim(coalesce(p_notes, '')))
    returning id into rid;
  else
    if not private.can_edit_route(rid) then
      raise exception 'route not found' using errcode = 'no_data_found';
    end if;
    update public.routes set title = btrim(p_title), mode = p_mode, starts_on = p_starts_on, ends_on = p_ends_on,
                             notes = btrim(coalesce(p_notes, ''))
    where id = rid;
    delete from public.route_stops where route_id = rid;
  end if;
  for s in select * from jsonb_array_elements(coalesce(p_stops, '[]'::jsonb)) loop
    perform private.insert_route_stop(rid, i, s);
    i := i + 1;
  end loop;
  return rid;
end;
$$;

create or replace function public.add_route_stop(p_route uuid, p_place uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_pos integer;
begin
  if not private.can_edit_route(p_route) then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  select coalesce(max(position) + 1, 0) into next_pos from public.route_stops where route_id = p_route;
  if next_pos > 99 then
    raise exception 'at most 100 stops' using errcode = 'check_violation';
  end if;
  perform private.insert_route_stop(p_route, next_pos, jsonb_build_object('place_id', p_place));
  update public.routes set updated_at = now() where id = p_route;
end;
$$;

-- Owner: invite a mutual follower.
create or replace function public.invite_to_route(p_route uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  r public.routes;
begin
  select * into r from public.routes where id = p_route and owner_id = me;
  if not found then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  if p_user = me or not private.is_mutual(me, p_user) then
    raise exception 'only mutual followers can be invited' using errcode = 'check_violation';
  end if;
  if (select count(*) from public.route_members where route_id = p_route) >= 20 then
    raise exception 'at most 20 people' using errcode = 'check_violation';
  end if;
  perform private.check_rate_limit('invite_to_route', 100, interval '24 hours');
  insert into public.route_members (route_id, user_id) values (p_route, p_user) on conflict do nothing;
  if found then
    perform private.notify(p_user, 'route_invite', jsonb_build_object(
      'route_id', p_route, 'name', r.title, 'username', (select username from public.profiles where id = me)));
  end if;
end;
$$;

-- Invitee: accept or decline.
create or replace function public.respond_route_invite(p_route uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid;
begin
  if p_accept then
    update public.route_members set status = 'accepted', accepted_at = now()
    where route_id = p_route and user_id = auth.uid() and status = 'invited';
    if not found then
      raise exception 'invite not found' using errcode = 'no_data_found';
    end if;
    select owner_id into owner from public.routes where id = p_route;
    perform private.notify(owner, 'route_invite_accepted', jsonb_build_object(
      'route_id', p_route, 'name', (select title from public.routes where id = p_route),
      'username', (select username from public.profiles where id = auth.uid())));
  else
    delete from public.route_members where route_id = p_route and user_id = auth.uid() and status = 'invited';
    if not found then
      raise exception 'invite not found' using errcode = 'no_data_found';
    end if;
  end if;
end;
$$;

-- Owner removes someone, or a member leaves (p_user = me).
create or replace function public.remove_route_member(p_route uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (p_user = auth.uid() or exists (select 1 from public.routes where id = p_route and owner_id = auth.uid())) then
    raise exception 'not allowed' using errcode = 'insufficient_privilege';
  end if;
  delete from public.route_members where route_id = p_route and user_id = p_user;
  if not found then
    raise exception 'member not found' using errcode = 'no_data_found';
  end if;
end;
$$;

-- People of a route (owner first), for the owner and members.
create or replace function public.route_people(p_route uuid)
returns table (user_id uuid, username text, display_name text, avatar_path text, role text)
language sql
stable
security definer
set search_path = ''
as $$
  select x.* from (
    select p.id as user_id, p.username, p.display_name, p.avatar_path, 'owner'::text as role
    from public.routes r join public.profiles p on p.id = r.owner_id
    where r.id = p_route and private.can_edit_route(p_route)
    union all
    select p.id, p.username, p.display_name, p.avatar_path, m.status
    from public.route_members m join public.profiles p on p.id = m.user_id
    where m.route_id = p_route and private.can_edit_route(p_route)
  ) x
  order by case x.role when 'owner' then 0 when 'accepted' then 1 else 2 end, x.display_name;
$$;

-- My pending invites.
create or replace function public.my_route_invites()
returns table (route_id uuid, title text, owner_username text, owner_name text, invited_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.title, p.username, p.display_name, m.invited_at
  from public.route_members m join public.routes r on r.id = m.route_id join public.profiles p on p.id = r.owner_id
  where m.user_id = auth.uid() and m.status = 'invited'
  order by m.invited_at desc;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.invite_to_route(uuid, uuid)',
    'public.respond_route_invite(uuid, boolean)',
    'public.remove_route_member(uuid, uuid)',
    'public.route_people(uuid)',
    'public.my_route_invites()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;

-- Live updates for everyone on the route (RLS decides who receives what).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.routes, public.route_stops, public.route_checklist_items, public.route_budget_items;
  end if;
end;
$$;
