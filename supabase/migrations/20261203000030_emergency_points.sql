-- Gezgin — emergency points layer (owner decisions 2026-12-03): hospitals, health centres, pharmacies,
-- police, gendarmerie, fire stations and AFAD, imported once from OpenStreetMap (ODbL, attribution shown
-- in the app) and edited only by moderators and admins. Readable by everyone, guests included (safety).

create type public.emergency_kind as enum ('hospital', 'health_center', 'pharmacy', 'police', 'gendarmerie', 'fire_station', 'afad');

create table public.emergency_points (
  id uuid primary key default gen_random_uuid(),
  kind public.emergency_kind not null,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  phone text check (phone is null or phone ~ '^[0-9+ ()-]{3,30}$'),
  lng double precision not null check (lng between -180 and 180),
  lat double precision not null check (lat between -90 and 90),
  osm_ref text unique,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index emergency_points_lnglat_idx on public.emergency_points (lng, lat);

alter table public.emergency_points enable row level security;
revoke all on public.emergency_points from anon, authenticated;

create or replace function private.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role('moderator') or private.has_role('admin');
$$;
grant execute on function private.is_moderator() to authenticated;

-- Points inside the visible map area (west, south, east, north).
create or replace function public.emergency_points_in_bbox(p_west double precision, p_south double precision, p_east double precision, p_north double precision)
returns table (id uuid, kind public.emergency_kind, name text, phone text, lng double precision, lat double precision)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.kind, e.name, e.phone, e.lng, e.lat
  from public.emergency_points e
  where e.lng between p_west and p_east and e.lat between p_south and p_north
  limit 3000;
$$;

-- Add (p_id null) or edit a point.
create or replace function public.mod_save_emergency_point(p_id uuid, p_kind public.emergency_kind, p_name text, p_phone text, p_lng double precision, p_lat double precision)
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
  if p_id is null then
    insert into public.emergency_points (kind, name, phone, lng, lat, updated_by)
    values (p_kind, btrim(p_name), nullif(btrim(coalesce(p_phone, '')), ''), p_lng, p_lat, auth.uid())
    returning id into rid;
  else
    update public.emergency_points
    set kind = p_kind, name = btrim(p_name), phone = nullif(btrim(coalesce(p_phone, '')), ''), lng = p_lng, lat = p_lat,
        updated_by = auth.uid(), updated_at = now()
    where id = p_id
    returning id into rid;
    if rid is null then
      raise exception 'not found' using errcode = 'no_data_found';
    end if;
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action)
  values (auth.uid(), 'emergency_point', rid::text, case when p_id is null then 'create' else 'update' end);
  return rid;
end;
$$;

create or replace function public.mod_delete_emergency_point(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then
    raise exception 'moderators only' using errcode = 'insufficient_privilege';
  end if;
  delete from public.emergency_points where id = p_id;
  if not found then
    raise exception 'not found' using errcode = 'no_data_found';
  end if;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action) values (auth.uid(), 'emergency_point', p_id::text, 'delete');
end;
$$;

revoke all on function public.emergency_points_in_bbox(double precision, double precision, double precision, double precision) from public;
grant execute on function public.emergency_points_in_bbox(double precision, double precision, double precision, double precision) to anon, authenticated;
revoke all on function public.mod_save_emergency_point(uuid, public.emergency_kind, text, text, double precision, double precision) from public, anon;
grant execute on function public.mod_save_emergency_point(uuid, public.emergency_kind, text, text, double precision, double precision) to authenticated;
revoke all on function public.mod_delete_emergency_point(uuid) from public, anon;
grant execute on function public.mod_delete_emergency_point(uuid) to authenticated;
