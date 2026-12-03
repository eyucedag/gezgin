-- Gezgin — OpenStreetMap import for emergency points, called only by the `emergency-import` Edge Function
-- (service role). Points a moderator has edited (updated_by set) are never overwritten.
create or replace function public.import_emergency_points(p_rows jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  insert into public.emergency_points (kind, name, phone, lng, lat, osm_ref)
  select (r ->> 'kind')::public.emergency_kind, left(btrim(r ->> 'name'), 120),
         case when (r ->> 'phone') ~ '^[0-9+ ()-]{3,30}$' then r ->> 'phone' end,
         (r ->> 'lng')::double precision, (r ->> 'lat')::double precision, r ->> 'osm_ref'
  from jsonb_array_elements(p_rows) r
  where coalesce(btrim(r ->> 'name'), '') <> ''
  on conflict (osm_ref) do update
    set kind = excluded.kind, name = excluded.name, phone = excluded.phone, lng = excluded.lng, lat = excluded.lat, updated_at = now()
    where public.emergency_points.updated_by is null;
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.import_emergency_points(jsonb) from public, anon, authenticated;
grant execute on function public.import_emergency_points(jsonb) to service_role;
