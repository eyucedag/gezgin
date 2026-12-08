-- Gezgin — route journeys together (owner decisions 2026-12-08):
-- 1) While people have an unfinished journey on the same route, they see each other's exact position
--    (foreground only, the same last_locations row as location sharing; removed when no longer needed).
-- 2) The owner can hand the route to an accepted member and leave it.
-- 3) Daily 14:00 (Europe/Istanbul) reminders 7, 5, 3, 2 and 1 days before a route starts.
alter type public.notification_type add value if not exists 'route_owner_transferred';
alter type public.notification_type add value if not exists 'route_starts_soon';

-- My unfinished journey on a route (null route: any route).
create or replace function private.on_route_journey(p_user uuid, p_route uuid default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.journeys j
    where j.owner_id = p_user and j.route_id is not null and j.status <> 'finished'
      and (p_route is null or j.route_id = p_route)
  );
$$;
revoke all on function private.on_route_journey(uuid, uuid) from public, anon;

-- Whether my last position may be kept (location sharing or a route journey).
create or replace function private.location_wanted(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.location_shares where owner_id = p_user and expires_at > now())
      or private.on_route_journey(p_user);
$$;
revoke all on function private.location_wanted(uuid) from public, anon;

create or replace function public.update_my_location(p_lng double precision, p_lat double precision, p_accuracy real default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.location_wanted(auth.uid()) then
    delete from public.last_locations where owner_id = auth.uid();
    return false;
  end if;
  insert into public.last_locations (owner_id, lng, lat, accuracy_m, updated_at)
  values (auth.uid(), p_lng, p_lat, p_accuracy, now())
  on conflict (owner_id) do update set lng = excluded.lng, lat = excluded.lat, accuracy_m = excluded.accuracy_m, updated_at = now();
  return true;
end;
$$;

create or replace function public.stop_location_share(p_viewer uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.location_shares where owner_id = auth.uid() and (p_viewer is null or viewer_id = p_viewer);
  if not private.location_wanted(auth.uid()) then
    delete from public.last_locations where owner_id = auth.uid();
  end if;
end;
$$;

-- Finishing a journey removes the stored position when nothing else needs it.
create or replace function public.update_journey(
  p_id uuid, p_status text, p_distance_m integer, p_moving_s integer, p_stops_passed integer, p_finished_at timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.journeys set
    status = p_status,
    distance_m = greatest(0, p_distance_m),
    moving_s = greatest(0, p_moving_s),
    stops_passed = greatest(0, least(p_stops_passed, 100)),
    finished_at = case when p_status = 'finished' then coalesce(least(p_finished_at, now()), now()) else null end
  where id = p_id and owner_id = auth.uid() and status <> 'finished';
  if not found and not exists (select 1 from public.journeys where id = p_id and owner_id = auth.uid()) then
    raise exception 'journey not found' using errcode = 'no_data_found';
  end if;
  if p_status = 'finished' and not private.location_wanted(auth.uid()) then
    delete from public.last_locations where owner_id = auth.uid();
  end if;
end;
$$;

-- Others on the same route journey as me, with their latest position (only while I am on it too).
create or replace function public.route_live_locations(p_route uuid)
returns table (user_id uuid, username text, display_name text, avatar_path text, lng double precision, lat double precision, updated_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name, p.avatar_path, l.lng, l.lat, l.updated_at
  from public.profiles p
  join public.last_locations l on l.owner_id = p.id
  where private.can_edit_route(p_route)
    and private.on_route_journey(auth.uid(), p_route)
    and p.id <> auth.uid()
    and private.on_route_journey(p.id, p_route)
    and (p.id = (select owner_id from public.routes where id = p_route)
         or exists (select 1 from public.route_members m where m.route_id = p_route and m.user_id = p.id and m.status = 'accepted'))
    and not private.blocked_between(auth.uid(), p.id)
  order by p.display_name;
$$;

-- Routes I take part in on which someone (me included) has an unfinished journey.
create or replace function public.my_active_route_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select r.id from public.routes r
  where (r.owner_id = auth.uid() or exists (select 1 from public.route_members m where m.route_id = r.id and m.user_id = auth.uid() and m.status = 'accepted'))
    and exists (
      select 1 from public.journeys j
      where j.route_id = r.id and j.status <> 'finished'
        and (j.owner_id = r.owner_id or exists (select 1 from public.route_members m where m.route_id = r.id and m.user_id = j.owner_id and m.status = 'accepted'))
    );
$$;

-- The owner hands the route to an accepted member and leaves it.
create or replace function public.transfer_route_owner(p_route uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text;
  me text;
begin
  select title into t from public.routes where id = p_route and owner_id = auth.uid();
  if not found then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  delete from public.route_members where route_id = p_route and user_id = p_user and status = 'accepted';
  if not found then
    raise exception 'member not found' using errcode = 'no_data_found';
  end if;
  update public.routes set owner_id = p_user where id = p_route;
  select username into me from public.profiles where id = auth.uid();
  perform private.notify(p_user, 'route_owner_transferred', jsonb_build_object('route_id', p_route, 'name', t, 'username', me));
end;
$$;

-- Reminders for routes starting in 7, 5, 3, 2 or 1 days (owner + accepted members).
create or replace function private.send_route_reminders(p_today date default (now() at time zone 'Europe/Istanbul')::date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer := 0;
  x record;
begin
  for x in
    select u.id as user_id, r.id as route_id, r.title, (r.starts_on - p_today) as days
    from public.routes r
    cross join lateral (
      select r.owner_id as id
      union
      select m.user_id from public.route_members m where m.route_id = r.id and m.status = 'accepted'
    ) u
    where r.starts_on - p_today in (7, 5, 3, 2, 1)
  loop
    perform private.notify(x.user_id, 'route_starts_soon', jsonb_build_object('route_id', x.route_id, 'name', x.title, 'days', x.days));
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke all on function private.send_route_reminders(date) from public, anon, authenticated;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.route_live_locations(uuid)',
    'public.my_active_route_ids()',
    'public.transfer_route_owner(uuid, uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;

-- 14:00 Europe/Istanbul = 11:00 UTC (Türkiye has no daylight saving time). Supabase only.
do $outer$
begin
  if to_regnamespace('cron') is null then
    return;
  end if;
  perform cron.schedule('route-reminders', '0 11 * * *', $job$ select private.send_route_reminders(); $job$);
end
$outer$;
