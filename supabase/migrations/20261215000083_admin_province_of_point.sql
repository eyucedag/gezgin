-- Province name of a point, for the admin site (staff only).
create or replace function public.admin_province_of(p_lat double precision, p_lng double precision)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select a.name_tr from public.admin_areas a
  where private.has_role('admin') and a.level = 1
    and a.code = private.area_of(extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326), 1::smallint, 0.1)
$$;
revoke all on function public.admin_province_of(double precision, double precision) from public, anon;
grant execute on function public.admin_province_of(double precision, double precision) to authenticated;
