-- Province and district name of a point, for the place suggestion form (any signed-in user).
-- Only boundary names are returned (already public OpenStreetMap data); no place or user data is touched.
create or replace function public.point_area(p_lat double precision, p_lng double precision)
returns table (province text, district text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select a.name_tr from public.admin_areas a
      where a.level = 1
        and a.code = private.area_of(extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326), 1::smallint, 0.1)),
    (select d.name_tr from public.admin_districts d
      where extensions.st_covers(d.geom, extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326))
      order by extensions.st_area(d.geom)
      limit 1)
  where auth.uid() is not null
    and p_lat between -90 and 90 and p_lng between -180 and 180
$$;
revoke all on function public.point_area(double precision, double precision) from public, anon;
grant execute on function public.point_area(double precision, double precision) to authenticated;
