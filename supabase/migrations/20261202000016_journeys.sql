-- Gezgin — Phase 3b: journeys (foreground tracking, owner decision 2026-12-02).
-- The app records while open, keeps an offline outbox and replays it. Every write is idempotent:
-- the client generates the journey id and numbers its points, so a retried upload never duplicates data.
-- Keeping the GPS track is the user's choice (`keep_track`); without it only the totals are stored.

create table public.journeys (
  id uuid primary key,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  route_id uuid references public.routes (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'paused', 'finished')),
  keep_track boolean not null default true,
  started_at timestamptz not null,
  finished_at timestamptz,
  distance_m integer not null default 0 check (distance_m between 0 and 100000000),
  moving_s integer not null default 0 check (moving_s between 0 and 100000000),
  stops_passed smallint not null default 0 check (stops_passed between 0 and 100),
  created_at timestamptz not null default now()
);
create index journeys_owner_idx on public.journeys (owner_id, started_at desc);

create table public.journey_points (
  journey_id uuid not null references public.journeys (id) on delete cascade,
  seq integer not null check (seq >= 0),
  recorded_at timestamptz not null,
  lng double precision not null check (lng between -180 and 180),
  lat double precision not null check (lat between -90 and 90),
  accuracy_m real check (accuracy_m is null or accuracy_m >= 0),
  primary key (journey_id, seq)
);

alter table public.journeys enable row level security;
alter table public.journey_points enable row level security;
revoke all on public.journeys, public.journey_points from anon, authenticated;
grant select on public.journeys, public.journey_points to authenticated;
create policy journeys_own on public.journeys for select to authenticated using (owner_id = (select auth.uid()));
create policy journey_points_own on public.journey_points for select to authenticated
using (exists (select 1 from public.journeys j where j.id = journey_id and j.owner_id = (select auth.uid())));

-- Idempotent start (the id comes from the device).
create or replace function public.start_journey(p_id uuid, p_route uuid, p_keep_track boolean, p_started_at timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if p_route is not null and not exists (select 1 from public.routes where id = p_route and owner_id = auth.uid()) then
    raise exception 'route not found' using errcode = 'no_data_found';
  end if;
  if exists (select 1 from public.journeys where id = p_id and owner_id <> auth.uid()) then
    raise exception 'journey not found' using errcode = 'no_data_found';
  end if;
  insert into public.journeys (id, owner_id, route_id, keep_track, started_at)
  values (p_id, auth.uid(), p_route, coalesce(p_keep_track, true), least(p_started_at, now()))
  on conflict (id) do nothing;
end;
$$;

-- Points arrive in batches [{seq, t, lng, lat, acc}] (≤ 500). Ignored when the user chose not to keep the track.
create or replace function public.append_journey_points(p_id uuid, p_points jsonb)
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
  if jsonb_typeof(p_points) <> 'array' or jsonb_array_length(p_points) > 500 then
    raise exception 'at most 500 points per batch' using errcode = 'check_violation';
  end if;
  if not j.keep_track then
    return;
  end if;
  insert into public.journey_points (journey_id, seq, recorded_at, lng, lat, accuracy_m)
  select p_id, (p ->> 'seq')::integer, (p ->> 't')::timestamptz, (p ->> 'lng')::double precision, (p ->> 'lat')::double precision,
         nullif(p ->> 'acc', '')::real
  from jsonb_array_elements(p_points) p
  on conflict (journey_id, seq) do nothing;
end;
$$;

-- Totals and status (pause / resume / finish). Totals are computed on the device from the filtered track.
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
end;
$$;

-- Deletes the stored track only (keeps the totals), or the whole journey.
create or replace function public.delete_journey(p_id uuid, p_track_only boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.journeys where id = p_id and owner_id = auth.uid()) then
    raise exception 'journey not found' using errcode = 'no_data_found';
  end if;
  if p_track_only then
    delete from public.journey_points where journey_id = p_id;
    update public.journeys set keep_track = false where id = p_id;
  else
    delete from public.journeys where id = p_id;
  end if;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.start_journey(uuid, uuid, boolean, timestamptz)',
    'public.append_journey_points(uuid, jsonb)',
    'public.update_journey(uuid, text, integer, integer, integer, timestamptz)',
    'public.delete_journey(uuid, boolean)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
