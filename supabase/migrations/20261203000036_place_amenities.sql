-- Gezgin — amenities of accommodation places (owner decision 2026-12-03): electricity, water tap, toilet, shower,
-- hot water, washing machine, kitchen, caravan dump station. Yes/no attributes chosen when a place is added or
-- suggested; corrections go through "wrong information". The map can filter by them (place_amenities_in_view).
-- Re-seeds attribute_definitions from catalog.ts (scripts/gen-catalog-sql.mjs; existing keys are updated).

-- BEGIN GENERATED CATALOG ATTRIBUTES (scripts/gen-catalog-sql.mjs — do not edit by hand)
insert into public.attribute_definitions (key, type, options, categories, subcategories, official_only_values, max_length, sort)
select key, type::public.attribute_type,
       (select array_agg(v) from jsonb_array_elements_text(options) v),
       (select coalesce(array_agg(v), '{}') from jsonb_array_elements_text(categories) v),
       (select coalesce(array_agg(v), '{}') from jsonb_array_elements_text(subcategories) v),
       (select array_agg(v) from jsonb_array_elements_text(official_only_values) v),
       max_length, sort
from jsonb_to_recordset($catalog_attributes$[{"key":"fee","type":"enum","options":["free","low","paid","unknown"],"categories":["accommodation"],"subcategories":["shower","toilet"],"official_only_values":null,"max_length":null,"sort":1},{"key":"potability","type":"enum","options":["potable","not_potable","unknown"],"categories":[],"subcategories":["water"],"official_only_values":["potable"],"max_length":null,"sort":2},{"key":"caravan_suitable","type":"boolean","options":null,"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":3},{"key":"vehicle_access","type":"enum","options":["car","four_by_four","foot_only","unknown"],"categories":["accommodation","nature"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":4},{"key":"internet","type":"enum","options":["none","weak","good","unknown"],"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":5},{"key":"season","type":"text","options":null,"categories":["accommodation","nature"],"subcategories":[],"official_only_values":null,"max_length":120,"sort":6},{"key":"opening_hours","type":"text","options":null,"categories":["culture"],"subcategories":["shower","toilet"],"official_only_values":null,"max_length":120,"sort":7},{"key":"amenity_electricity","type":"boolean","options":null,"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":20},{"key":"amenity_water","type":"boolean","options":null,"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":21},{"key":"amenity_toilet","type":"boolean","options":null,"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":22},{"key":"amenity_shower","type":"boolean","options":null,"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":23},{"key":"amenity_hot_water","type":"boolean","options":null,"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":24},{"key":"amenity_laundry","type":"boolean","options":null,"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":25},{"key":"amenity_kitchen","type":"boolean","options":null,"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":26},{"key":"amenity_dump_station","type":"boolean","options":null,"categories":["accommodation"],"subcategories":[],"official_only_values":null,"max_length":null,"sort":27}]$catalog_attributes$::jsonb)
  as x(key text, type text, options jsonb, categories jsonb, subcategories jsonb, official_only_values jsonb, max_length integer, sort smallint)
on conflict (key) do update set type = excluded.type, options = excluded.options, categories = excluded.categories,
  subcategories = excluded.subcategories, official_only_values = excluded.official_only_values,
  max_length = excluded.max_length, sort = excluded.sort;
-- END GENERATED CATALOG ATTRIBUTES

-- Amenities of the published places in view that have any (merged with places_in_view in the app).
create or replace function public.place_amenities_in_view(
  min_lng double precision, min_lat double precision, max_lng double precision, max_lat double precision
)
returns table (id uuid, amenities text[])
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, array(select k from jsonb_each(p.attributes) e(k, v) where k like 'amenity\_%' and v = 'true'::jsonb order by k)
  from public.places p
  where p.status = 'published'
    and p.sensitivity <> 'restricted'
    and p.attributes ?| array['amenity_electricity', 'amenity_water', 'amenity_toilet', 'amenity_shower', 'amenity_hot_water', 'amenity_laundry', 'amenity_kitchen', 'amenity_dump_station']
    and p.location operator(extensions.&&) extensions.st_makeenvelope(
      greatest(min_lng, -180), greatest(min_lat, -90), least(max_lng, 180), least(max_lat, 90), 4326
    )::extensions.geography
  limit 5000;
$$;
revoke all on function public.place_amenities_in_view(double precision, double precision, double precision, double precision) from public, anon;
grant execute on function public.place_amenities_in_view(double precision, double precision, double precision, double precision) to authenticated;
