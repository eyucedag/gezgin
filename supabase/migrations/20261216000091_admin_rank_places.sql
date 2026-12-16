-- Admin place list ranking: most popular (weighted rating), most visited, most reviewed.
-- admin_find_places is left unchanged; this is a separate read-only function.
create or replace function public.admin_rank_places(p_query text, p_sort text)
returns table (
  id uuid, name text, subcategory text, status text, lng double precision, lat double precision,
  merged_into_id uuid, created_at timestamptz, reviews integer, saves integer, photos integer,
  visits integer, rating_avg numeric, rating_count integer, score numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  q text := lower(btrim(coalesce(p_query, '')));
  prior_weight constant numeric := 5;
  global_avg numeric;
begin
  if not private.has_role('admin') then
    raise exception 'admins only' using errcode = 'insufficient_privilege';
  end if;
  if p_sort not in ('popular', 'visited', 'reviewed') then
    raise exception 'invalid sort' using errcode = 'invalid_parameter_value';
  end if;
  select coalesce(avg(r.rating), 0) into global_avg from public.place_reviews r where r.status = 'published';
  return query
    with s as (
      select p.id, p.name, p.subcategory, p.status::text as status,
             extensions.st_x(p.location::extensions.geometry) as lng,
             extensions.st_y(p.location::extensions.geometry) as lat,
             p.merged_into_id, p.created_at,
             (select count(*)::integer from public.place_reviews r where r.place_id = p.id) as reviews,
             (select count(*)::integer from public.saved_places sp where sp.place_id = p.id) as saves,
             (select count(*)::integer from public.place_photos f where f.place_id = p.id) as photos,
             (select count(*)::integer from public.visited_places v where v.place_id = p.id) as visits,
             (select avg(r.rating) from public.place_reviews r where r.place_id = p.id and r.status = 'published') as ravg,
             (select count(*)::integer from public.place_reviews r where r.place_id = p.id and r.status = 'published') as rcount
      from public.places p
      where q = '' or lower(p.name) like '%' || q || '%' or p.id::text = q
    )
    select s.id, s.name, s.subcategory, s.status, s.lng, s.lat, s.merged_into_id, s.created_at,
           s.reviews, s.saves, s.photos, s.visits, round(s.ravg, 1), s.rcount,
           case when s.rcount = 0 then null
                else round((s.rcount * s.ravg + prior_weight * global_avg) / (s.rcount + prior_weight), 2) end
    from s
    order by
      case p_sort
        when 'visited' then s.visits::numeric
        when 'reviewed' then s.reviews::numeric
        else coalesce((s.rcount * s.ravg + prior_weight * global_avg) / (s.rcount + prior_weight), 0)
      end desc,
      s.rcount desc, s.visits desc, s.created_at desc
    limit 50;
end;
$$;

revoke all on function public.admin_rank_places(text, text) from public, anon;
grant execute on function public.admin_rank_places(text, text) to authenticated;
