-- "Today near you" picks come from the user's district (owner request 2026-12-21). When the district has fewer than
-- five eligible places, or the point is in no known district, the whole province is used instead.
-- The return type changes (area_key replaces province), so the function created in 0100 (today, no data) is replaced.
drop function if exists public.daily_place_candidates(double precision, double precision, text, integer);

create function public.daily_place_candidates(
  p_lat double precision, p_lng double precision, p_seed text, p_limit integer default 40
)
returns table (area_key text, id uuid, lng double precision, lat double precision, category text, subcategory text)
language sql
stable
security definer
set search_path = ''
as $$
  with pt as (
    select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326) as g
    where auth.uid() is not null and p_lat between -90 and 90 and p_lng between -180 and 180
  ),
  prov as (
    select a.name_tr, a.geom
    from pt, public.admin_areas a
    where a.level = 1 and a.code = private.area_of(pt.g, 1::smallint, 0.1)
  ),
  dist as (
    select d.name_tr, d.geom
    from pt, public.admin_districts d
    where extensions.st_covers(d.geom, pt.g)
    order by extensions.st_area(d.geom)
    limit 1
  ),
  eligible as (
    select p.id, private.public_point(p) as pt, p.category, p.subcategory
    from public.places p
    join public.subcategories s on s.slug = p.subcategory and s.active
    where p.status = 'published' and p.sensitivity <> 'restricted' and p.category <> 'travel_needs'
  ),
  in_dist as (
    select e.* from eligible e, dist d
    where e.pt operator(extensions.&&) d.geom and extensions.st_covers(d.geom, e.pt)
  ),
  in_prov as (
    select e.* from eligible e, prov v
    where e.pt operator(extensions.&&) v.geom and extensions.st_covers(v.geom, e.pt)
  ),
  chosen as (
    select (select v.name_tr from prov v) || '/' || (select d.name_tr from dist d) as key, i.id, i.pt, i.category, i.subcategory
    from in_dist i
    where (select count(*) from in_dist) >= 5
    union all
    select (select v.name_tr from prov v), i.id, i.pt, i.category, i.subcategory
    from in_prov i
    where (select count(*) from in_dist) < 5
  )
  select c.key, c.id, extensions.st_x(c.pt), extensions.st_y(c.pt), c.category, c.subcategory
  from chosen c
  order by md5(coalesce(p_seed, '') || c.id::text)
  limit least(greatest(coalesce(p_limit, 40), 1), 100);
$$;
revoke all on function public.daily_place_candidates(double precision, double precision, text, integer) from public, anon;
grant execute on function public.daily_place_candidates(double precision, double precision, text, integer) to authenticated;
