-- Gezgin — Phase 2c follow-up.
-- 1) search_places / nearby_places measured distance from the exact location; for "approximate" places that
--    would let a caller triangulate the real point. Distances and ordering now use the public (snapped) point.
-- 2) places_by_ids: visible places by id with public coordinates (saved / visited lists).

create or replace function public.search_places(
  p_query text, p_lng double precision default null, p_lat double precision default null, p_limit integer default 20
)
returns table (id uuid, name text, category text, subcategory text, lng double precision, lat double precision, distance_m integer)
language sql
stable
security definer
set search_path = ''
as $$
  with q as (select lower(extensions.unaccent(btrim(coalesce(p_query, '')))) as text)
  select p.id, p.name, p.category, p.subcategory,
         extensions.st_x(private.public_point(p)), extensions.st_y(private.public_point(p)),
         case when p_lng is null or p_lat is null then null
              else round(extensions.st_distance(private.public_point(p)::extensions.geography,
                     extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography))::integer end
  from public.places p, q
  where char_length(q.text) >= 2
    and p.status = 'published' and p.sensitivity <> 'restricted'
    and (lower(extensions.unaccent(p.name)) like '%' || q.text || '%'
         or extensions.similarity(lower(extensions.unaccent(p.name)), q.text) > 0.35)
  order by (lower(extensions.unaccent(p.name)) like q.text || '%') desc,
           extensions.similarity(lower(extensions.unaccent(p.name)), q.text) desc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
$$;

create or replace function public.nearby_places(
  p_lng double precision, p_lat double precision, p_categories text[] default null, p_limit integer default 30
)
returns table (id uuid, name text, category text, subcategory text, lng double precision, lat double precision, distance_m integer)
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
  )
  select h.id, h.name, h.category, h.subcategory, extensions.st_x(h.pt), extensions.st_y(h.pt),
         round(extensions.st_distance(h.pt::extensions.geography, me.g))::integer as distance_m
  from hits h, me
  order by distance_m, h.name
  limit least(greatest(coalesce(p_limit, 30), 1), 100);
$$;

create or replace function public.places_by_ids(p_ids uuid[])
returns table (id uuid, name text, category text, subcategory text, lng double precision, lat double precision)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.category, p.subcategory, extensions.st_x(private.public_point(p)), extensions.st_y(private.public_point(p))
  from public.places p
  where p.id = any (p_ids[1:500]) and p.status = 'published' and p.sensitivity <> 'restricted';
$$;

revoke all on function public.places_by_ids(uuid[]) from public;
grant execute on function public.places_by_ids(uuid[]) to anon, authenticated;
