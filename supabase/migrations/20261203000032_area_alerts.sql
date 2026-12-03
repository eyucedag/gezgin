-- Gezgin — area alerts (owner decision 2026-12-03): moderators / admins publish short notices (road closed,
-- forest fire, wild animal …) for whole provinces or a circle around a map point, for a limited time.
-- The app shows the ones that cover my position or the map area I am looking at. Readable by everyone,
-- guests included (safety).

create type public.alert_severity as enum ('info', 'warning', 'danger');

create table public.area_alerts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 3 and 80),
  body text not null default '' check (char_length(body) <= 500),
  severity public.alert_severity not null default 'warning',
  province_codes text[] check (province_codes is null or cardinality(province_codes) between 1 and 81),
  lng double precision check (lng between -180 and 180),
  lat double precision check (lat between -90 and 90),
  radius_km integer check (radius_km between 1 and 300),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint area_alerts_one_area check (
    (province_codes is not null and lng is null and lat is null and radius_km is null)
    or (province_codes is null and lng is not null and lat is not null and radius_km is not null)
  ),
  constraint area_alerts_time check (ends_at > starts_at and ends_at <= starts_at + interval '31 days')
);
create index area_alerts_ends_idx on public.area_alerts (ends_at);

alter table public.area_alerts enable row level security;
revoke all on public.area_alerts from anon, authenticated;

-- Shape of one alert (provinces merged, or a circle) — for intersection tests.
create or replace function private.area_alert_geom(a public.area_alerts)
returns extensions.geography
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when a.province_codes is not null then
      (select extensions.st_union(g.geom)::extensions.geography from public.admin_areas g where g.level = 1 and g.code = any (a.province_codes))
    else extensions.st_buffer(extensions.st_setsrid(extensions.st_makepoint(a.lng, a.lat), 4326)::extensions.geography, a.radius_km * 1000.0)
  end;
$$;

-- Active alerts for my position (may be null) and the visible map area (may be null).
create or replace function public.area_alerts_for(
  p_lng double precision default null, p_lat double precision default null,
  p_west double precision default null, p_south double precision default null,
  p_east double precision default null, p_north double precision default null)
returns table (id uuid, title text, body text, severity public.alert_severity, ends_at timestamptz, area_label text,
               at_me boolean, province_codes text[], lng double precision, lat double precision, radius_km integer)
language sql
stable
security definer
set search_path = ''
as $$
  with active as (
    select a.*, private.area_alert_geom(a) as g from public.area_alerts a
    where a.starts_at <= now() and a.ends_at > now()
  )
  select x.id, x.title, x.body, x.severity, x.ends_at,
         case when x.province_codes is not null then
           (select string_agg(g.name_tr, ', ' order by g.name_tr) from public.admin_areas g where g.level = 1 and g.code = any (x.province_codes))
         end,
         coalesce(p_lng is not null and p_lat is not null
                  and extensions.st_intersects(x.g, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography), false),
         x.province_codes, x.lng, x.lat, x.radius_km
  from active x
  where (p_lng is not null and p_lat is not null
         and extensions.st_intersects(x.g, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography))
     or (p_west is not null
         and extensions.st_intersects(x.g, extensions.st_makeenvelope(p_west, p_south, p_east, p_north, 4326)::extensions.geography))
  order by x.severity desc, x.ends_at
  limit 50;
$$;

-- Province list for the alert editor (Türkiye).
create or replace function public.province_list()
returns table (code text, name_tr text)
language sql
stable
security definer
set search_path = ''
as $$
  select code, name_tr from public.admin_areas where level = 1 and country_code = 'TUR' order by name_tr;
$$;

-- Moderators: all alerts that have not ended (to edit / delete).
create or replace function public.mod_area_alerts()
returns setof public.area_alerts
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then
    raise exception 'moderators only' using errcode = 'insufficient_privilege';
  end if;
  return query select * from public.area_alerts where ends_at > now() order by ends_at;
end;
$$;

create or replace function public.mod_save_area_alert(
  p_id uuid, p_title text, p_body text, p_severity public.alert_severity, p_province_codes text[],
  p_lng double precision, p_lat double precision, p_radius_km integer, p_hours integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid;
begin
  if not private.is_moderator() then
    raise exception 'moderators only' using errcode = 'insufficient_privilege';
  end if;
  if p_hours is null or p_hours < 1 or p_hours > 24 * 31 then
    raise exception 'duration 1 hour to 31 days' using errcode = 'check_violation';
  end if;
  if p_province_codes is not null and exists (
    select 1 from unnest(p_province_codes) c where not exists (select 1 from public.admin_areas g where g.level = 1 and g.code = c)
  ) then
    raise exception 'unknown province' using errcode = 'check_violation';
  end if;
  if p_id is null then
    insert into public.area_alerts (title, body, severity, province_codes, lng, lat, radius_km, ends_at, created_by)
    values (btrim(p_title), btrim(coalesce(p_body, '')), p_severity, p_province_codes, p_lng, p_lat, p_radius_km,
            now() + make_interval(hours => p_hours), auth.uid())
    returning id into rid;
  else
    update public.area_alerts
    set title = btrim(p_title), body = btrim(coalesce(p_body, '')), severity = p_severity, province_codes = p_province_codes,
        lng = p_lng, lat = p_lat, radius_km = p_radius_km, starts_at = least(starts_at, now()),
        ends_at = now() + make_interval(hours => p_hours), updated_at = now()
    where id = p_id
    returning id into rid;
    if rid is null then
      raise exception 'not found' using errcode = 'no_data_found';
    end if;
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action)
  values (auth.uid(), 'area_alert', rid::text, case when p_id is null then 'create' else 'update' end);
  return rid;
end;
$$;

create or replace function public.mod_delete_area_alert(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then
    raise exception 'moderators only' using errcode = 'insufficient_privilege';
  end if;
  delete from public.area_alerts where id = p_id;
  if not found then
    raise exception 'not found' using errcode = 'no_data_found';
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action) values (auth.uid(), 'area_alert', p_id::text, 'delete');
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.area_alerts_for(double precision, double precision, double precision, double precision, double precision, double precision)',
    'public.province_list()'
  ] loop
    execute format('revoke all on function %s from public', f);
    execute format('grant execute on function %s to anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.mod_area_alerts()',
    'public.mod_save_area_alert(uuid, text, text, public.alert_severity, text[], double precision, double precision, integer, integer)',
    'public.mod_delete_area_alert(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
revoke all on function private.area_alert_geom(public.area_alerts) from public, anon, authenticated;
