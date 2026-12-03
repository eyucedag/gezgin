-- Gezgin — guest mode narrowed (owner decision 2026-12-03): without an account only the place icons are
-- visible on the map (places_in_view: position + category, no name). Details, ratings, reviews and search
-- now need an account. Only removes execute rights from `anon`; no data changes.
do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('place_detail', 'place_rating', 'place_review_list', 'search_places', 'nearby_places', 'places_by_ids')
  loop
    execute format('revoke execute on function %s from anon, public', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
