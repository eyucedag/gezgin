-- Candidates for the map's "today near you" picks: published places in the same province as the point,
-- without the "travel needs" category (water, toilet, shower …), in a stable per-seed random order.
-- The app picks a few of them (variety rules) and keeps them for the day. Signed-in users only.
create or replace function public.daily_place_candidates(
  p_lat double precision, p_lng double precision, p_seed text, p_limit integer default 40
)
returns table (province text, id uuid, lng double precision, lat double precision, category text, subcategory text)
language sql
stable
security definer
set search_path = ''
as $$
  with here as (
    select a.name_tr, a.geom
    from public.admin_areas a
    where a.level = 1
      and a.code = private.area_of(extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326), 1::smallint, 0.1)
  )
  select h.name_tr, p.id,
         extensions.st_x(private.public_point(p)),
         extensions.st_y(private.public_point(p)),
         p.category, p.subcategory
  from here h
  join public.places p
    on p.location operator(extensions.&&) extensions.st_envelope(h.geom)::extensions.geography
   and extensions.st_covers(h.geom, private.public_point(p)::extensions.geometry)
  join public.subcategories s on s.slug = p.subcategory and s.active
  where auth.uid() is not null
    and p_lat between -90 and 90 and p_lng between -180 and 180
    and p.status = 'published'
    and p.sensitivity <> 'restricted'
    and p.category <> 'travel_needs'
  order by md5(coalesce(p_seed, '') || p.id::text)
  limit least(greatest(coalesce(p_limit, 40), 1), 100);
$$;
revoke all on function public.daily_place_candidates(double precision, double precision, text, integer) from public, anon;
grant execute on function public.daily_place_candidates(double precision, double precision, text, integer) to authenticated;
