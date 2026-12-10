-- Gezgin — ending a route journey (owner request 2026-12-10):
-- * When the route owner finishes (or discards) their journey on a route, every other unfinished journey on that
--   route ends too, and those people are notified. Others finishing or leaving only end their own journey.
-- * A journey that was ended this way still takes the device's final totals.
alter type public.notification_type add value if not exists 'route_journey_ended';

-- Ends the others' journeys on a route the actor owns (no-op otherwise).
create or replace function private.end_route_journeys(p_route uuid, p_actor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.routes;
  me text;
  ended uuid;
begin
  select * into r from public.routes where id = p_route and owner_id = p_actor;
  if not found then
    return;
  end if;
  select username into me from public.profiles where id = p_actor;
  for ended in
    update public.journeys set status = 'finished', finished_at = now()
    where route_id = p_route and owner_id <> p_actor and status <> 'finished'
    returning owner_id
  loop
    perform private.notify(ended, 'route_journey_ended', jsonb_build_object('route_id', r.id, 'name', r.title, 'username', me));
    if not private.location_wanted(ended) then
      delete from public.last_locations where owner_id = ended;
    end if;
  end loop;
end;
$$;
revoke all on function private.end_route_journeys(uuid, uuid) from public, anon;

create or replace function public.update_journey(
  p_id uuid, p_status text, p_distance_m integer, p_moving_s integer, p_stops_passed integer, p_finished_at timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
begin
  update public.journeys set
    status = p_status,
    distance_m = greatest(0, p_distance_m),
    moving_s = greatest(0, p_moving_s),
    stops_passed = greatest(0, least(p_stops_passed, 100)),
    finished_at = case when p_status = 'finished' then coalesce(least(p_finished_at, now()), now()) else null end
  where id = p_id and owner_id = auth.uid() and status <> 'finished'
  returning route_id into rid;
  if found then
    if p_status = 'finished' and rid is not null then
      perform private.end_route_journeys(rid, auth.uid());
    end if;
  else
    -- Already finished (by me earlier, or by the route owner): the device's latest totals still count.
    update public.journeys set
      distance_m = greatest(distance_m, p_distance_m, 0),
      moving_s = greatest(moving_s, p_moving_s, 0),
      stops_passed = greatest(stops_passed, least(p_stops_passed, 100), 0)
    where id = p_id and owner_id = auth.uid();
    if not found then
      raise exception 'journey not found' using errcode = 'no_data_found';
    end if;
  end if;
  if p_status = 'finished' and not private.location_wanted(auth.uid()) then
    delete from public.last_locations where owner_id = auth.uid();
  end if;
end;
$$;

create or replace function public.delete_journey(p_id uuid, p_track_only boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  j public.journeys;
begin
  select * into j from public.journeys where id = p_id and owner_id = auth.uid();
  if not found then
    raise exception 'journey not found' using errcode = 'no_data_found';
  end if;
  if p_track_only then
    delete from public.journey_points where journey_id = p_id;
    update public.journeys set keep_track = false where id = p_id;
  else
    delete from public.journeys where id = p_id;
    -- The owner stopping a running route journey without saving ends it for everyone too.
    if j.route_id is not null and j.status <> 'finished' then
      perform private.end_route_journeys(j.route_id, auth.uid());
    end if;
    if not private.location_wanted(auth.uid()) then
      delete from public.last_locations where owner_id = auth.uid();
    end if;
  end if;
end;
$$;
