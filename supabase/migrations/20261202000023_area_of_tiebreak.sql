-- Gezgin — travel statistics: when a point touches two simplified shapes (e.g. Monaco inside the coarse
-- outline of France), the smaller area wins.
create or replace function private.area_of(pt extensions.geometry, p_level smallint, p_within double precision)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select a.code from public.admin_areas a
  where a.level = p_level and extensions.st_dwithin(a.geom, pt, p_within)
  order by extensions.st_distance(a.geom, pt), extensions.st_area(a.geom)
  limit 1;
$$;
revoke all on function private.area_of(extensions.geometry, smallint, double precision) from public, anon, authenticated;
