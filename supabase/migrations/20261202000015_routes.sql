-- Gezgin — Phase 3a: routes (owner decisions 2026-12-02).
-- Private to their owner for now (sharing comes with Explore). Straight lines between stops; distances are
-- computed in the app. Stops are free points or Gezgin places (then the place's public point is stored,
-- so an approximate place never leaks its exact position into a route).

create type public.route_mode as enum ('walking', 'hiking', 'bicycle', 'motorcycle', 'car', 'public_transport', 'mixed');
create type public.route_stop_type as enum ('waypoint', 'overnight', 'supply', 'sight');

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 120),
  mode public.route_mode not null default 'walking',
  starts_on date,
  ends_on date,
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create index routes_owner_idx on public.routes (owner_id, updated_at desc);
create trigger routes_set_updated_at before update on public.routes for each row execute function private.set_updated_at();

create table public.route_stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes (id) on delete cascade,
  position smallint not null check (position between 0 and 99),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  stop_type public.route_stop_type not null default 'waypoint',
  place_id uuid references public.places (id) on delete set null,
  lng double precision not null check (lng between -180 and 180),
  lat double precision not null check (lat between -90 and 90),
  note text not null default '' check (char_length(note) <= 500),
  unique (route_id, position) deferrable initially deferred
);
create index route_stops_route_idx on public.route_stops (route_id, position);

alter table public.routes enable row level security;
alter table public.route_stops enable row level security;
revoke all on public.routes, public.route_stops from anon, authenticated;
-- Owner reads directly; all writes go through save_route / delete_route / add_route_stop.
grant select on public.routes, public.route_stops to authenticated;
create policy routes_own on public.routes for select to authenticated using (owner_id = (select auth.uid()));
create policy route_stops_own on public.route_stops for select to authenticated
using (exists (select 1 from public.routes r where r.id = route_id and r.owner_id = (select auth.uid())));

-- Inserts one stop; a place_id is resolved to the place's name and public (snapped) point.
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
  insert into public.route_stops (route_id, position, name, stop_type, place_id, lng, lat, note)
  values (p_route, p_position,
          coalesce(nullif(btrim(s ->> 'name'), ''), pname),
          coalesce(nullif(s ->> 'stop_type', ''), 'waypoint')::public.route_stop_type,
          pid,
          coalesce(plng, (s ->> 'lng')::double precision),
          coalesce(plat, (s ->> 'lat')::double precision),
          btrim(coalesce(s ->> 'note', '')));
end;
$$;
revoke all on function private.insert_route_stop(uuid, integer, jsonb) from public, anon, authenticated;

-- Create (p_id null) or update a route together with its ordered stops (0–100), in one transaction.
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
    update public.routes set title = btrim(p_title), mode = p_mode, starts_on = p_starts_on, ends_on = p_ends_on,
                             notes = btrim(coalesce(p_notes, ''))
    where id = rid and owner_id = auth.uid();
    if not found then
      raise exception 'route not found' using errcode = 'no_data_found';
    end if;
    delete from public.route_stops where route_id = rid;
  end if;
  for s in select * from jsonb_array_elements(coalesce(p_stops, '[]'::jsonb)) loop
    perform private.insert_route_stop(rid, i, s);
    i := i + 1;
  end loop;
  return rid;
end;
$$;

-- "Add to route" from a place card: appends the place as the last stop.
create or replace function public.add_route_stop(p_route uuid, p_place uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_pos integer;
begin
  if not exists (select 1 from public.routes where id = p_route and owner_id = auth.uid()) then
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

create or replace function public.delete_route(p_route uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.routes where id = p_route and owner_id = auth.uid();
  if not found then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.save_route(uuid, text, public.route_mode, date, date, text, jsonb)',
    'public.add_route_stop(uuid, uuid)',
    'public.delete_route(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
