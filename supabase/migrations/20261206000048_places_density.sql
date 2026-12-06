-- Zoomed-out map: a density summary instead of thousands of single points.
-- Places are grouped into square grid cells (cell size from the app, by zoom) and per subcategory, so the
-- app can still apply its category / subcategory filters. Only the cell centre and a count leave the server.

create function public.places_density(
  min_lng double precision, min_lat double precision, max_lng double precision, max_lat double precision,
  cell_deg double precision
)
returns table (lng double precision, lat double precision, subcategory text, n integer)
language sql
stable
security definer
set search_path = ''
as $$
  with c as (select least(greatest(coalesce(cell_deg, 0.25), 0.02), 5.0) as d),
  pts as (
    select extensions.st_x(private.public_point(p)) as x, extensions.st_y(private.public_point(p)) as y, p.subcategory
    from public.places p
    join public.subcategories s on s.slug = p.subcategory and s.active
    where p.status = 'published'
      and p.sensitivity <> 'restricted'
      and p.location operator(extensions.&&) extensions.st_makeenvelope(
        greatest(min_lng, -180), greatest(min_lat, -90), least(max_lng, 180), least(max_lat, 90), 4326
      )::extensions.geography
  )
  select (floor(pts.x / c.d) + 0.5) * c.d, (floor(pts.y / c.d) + 0.5) * c.d, pts.subcategory, count(*)::integer
  from pts, c
  group by floor(pts.x / c.d), floor(pts.y / c.d), pts.subcategory, c.d
  limit 20000;
$$;

revoke all on function public.places_density(double precision, double precision, double precision, double precision, double precision) from public;
grant execute on function public.places_density(double precision, double precision, double precision, double precision, double precision) to anon, authenticated;
