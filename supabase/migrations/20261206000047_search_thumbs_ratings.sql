-- Search and nearby lists show a thumbnail and rating, and can be sorted by distance, rating or review count.
-- Return types change, so both functions are dropped and recreated (no data is touched).

drop function if exists public.search_places(text, double precision, double precision, integer);
drop function if exists public.nearby_places(double precision, double precision, text[], integer);

-- Newest approved photo thumbnail + published review summary of a place.
create or replace function private.place_list_extras(p_place_id uuid)
returns table (thumb_path text, rating_avg numeric, rating_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select ph.thumb_path from public.place_photos ph
      where ph.place_id = p_place_id and ph.status = 'approved'
      order by ph.created_at desc limit 1),
    (select round(avg(r.rating)::numeric, 1) from public.place_reviews r where r.place_id = p_place_id and r.status = 'published'),
    (select count(*)::integer from public.place_reviews r where r.place_id = p_place_id and r.status = 'published');
$$;

create function public.search_places(
  p_query text, p_lng double precision default null, p_lat double precision default null, p_limit integer default 20
)
returns table (id uuid, name text, category text, subcategory text, lng double precision, lat double precision, distance_m integer,
               thumb_path text, rating_avg numeric, rating_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  with q as (select lower(extensions.unaccent(btrim(coalesce(p_query, '')))) as text),
  hits as (
    select p.id, p.name, p.category, p.subcategory,
           extensions.st_x(private.public_point(p)) as lng, extensions.st_y(private.public_point(p)) as lat,
           case when p_lng is null or p_lat is null then null
                else round(extensions.st_distance(private.public_point(p)::extensions.geography,
                       extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography))::integer end as distance_m,
           (lower(extensions.unaccent(p.name)) like q.text || '%') as prefix,
           extensions.similarity(lower(extensions.unaccent(p.name)), q.text) as sim
    from public.places p, q
    where char_length(q.text) >= 2
      and p.status = 'published' and p.sensitivity <> 'restricted'
      and (lower(extensions.unaccent(p.name)) like '%' || q.text || '%'
           or extensions.similarity(lower(extensions.unaccent(p.name)), q.text) > 0.35)
    order by prefix desc, sim desc
    limit least(greatest(coalesce(p_limit, 20), 1), 50)
  )
  select h.id, h.name, h.category, h.subcategory, h.lng, h.lat, h.distance_m, x.thumb_path, x.rating_avg, x.rating_count
  from hits h cross join lateral private.place_list_extras(h.id) x
  order by h.prefix desc, h.sim desc;
$$;

create function public.nearby_places(
  p_lng double precision, p_lat double precision, p_categories text[] default null, p_limit integer default 30
)
returns table (id uuid, name text, category text, subcategory text, lng double precision, lat double precision, distance_m integer,
               thumb_path text, rating_avg numeric, rating_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography as g),
  hits as (
    select p.id, p.name, p.category, p.subcategory, private.public_point(p) as pt
    from public.places p, me
    where p.status = 'published' and p.sensitivity <> 'restricted'
      and (p_categories is null or p.category = any (p_categories))
      and extensions.st_dwithin(p.location, me.g, 100000)
  ),
  near as (
    select h.id, h.name, h.category, h.subcategory, extensions.st_x(h.pt) as lng, extensions.st_y(h.pt) as lat,
           round(extensions.st_distance(h.pt::extensions.geography, me.g))::integer as distance_m
    from hits h, me
    order by distance_m, h.name
    limit least(greatest(coalesce(p_limit, 30), 1), 100)
  )
  select n.id, n.name, n.category, n.subcategory, n.lng, n.lat, n.distance_m, x.thumb_path, x.rating_avg, x.rating_count
  from near n cross join lateral private.place_list_extras(n.id) x
  order by n.distance_m, n.name;
$$;

revoke all on function private.place_list_extras(uuid) from public, anon, authenticated;
revoke all on function public.search_places(text, double precision, double precision, integer) from public;
grant execute on function public.search_places(text, double precision, double precision, integer) to anon, authenticated;
revoke all on function public.nearby_places(double precision, double precision, text[], integer) from public;
grant execute on function public.nearby_places(double precision, double precision, text[], integer) to anon, authenticated;
