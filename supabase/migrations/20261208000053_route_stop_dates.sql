-- Gezgin — optional start / end dates per route stop (owner request 2026-12-08). Additive only.

alter table public.route_stops
  add column starts_on date,
  add column ends_on date,
  add constraint route_stops_dates_order check (ends_on is null or starts_on is null or ends_on >= starts_on);

-- Same as before (0015), plus the two dates from the stop JSON ("YYYY-MM-DD" or missing).
create or replace function private.insert_route_stop(p_route uuid, p_position integer, s jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
  pid uuid := nullif(s ->> 'place_id', '')::uuid;
  pname text;
  plng double precision;
  plat double precision;
begin
  if pid is not null then
    select p.name, extensions.st_x(private.public_point(p)), extensions.st_y(private.public_point(p)) into pname, plng, plat
    from public.places p where p.id = pid and p.status = 'published' and p.sensitivity <> 'restricted';
    if not found then
      raise exception 'place not found' using errcode = 'no_data_found';
    end if;
  end if;
  insert into public.route_stops (route_id, position, name, stop_type, place_id, lng, lat, note, starts_on, ends_on)
  values (p_route, p_position,
          coalesce(nullif(btrim(s ->> 'name'), ''), pname),
          coalesce(nullif(s ->> 'stop_type', ''), 'waypoint')::public.route_stop_type,
          pid,
          coalesce(plng, (s ->> 'lng')::double precision),
          coalesce(plat, (s ->> 'lat')::double precision),
          btrim(coalesce(s ->> 'note', '')),
          nullif(s ->> 'starts_on', '')::date,
          nullif(s ->> 'ends_on', '')::date);
end;
$$;
revoke all on function private.insert_route_stop(uuid, integer, jsonb) from public, anon, authenticated;
