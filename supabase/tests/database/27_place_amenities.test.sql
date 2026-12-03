begin;
\ir helpers.psql
select plan(4);

select is((select count(*)::int from public.attribute_definitions where key like 'amenity\_%'), 8, 'eight amenities');
select lives_ok($$ select private.validate_place_attributes('campsite', '{"amenity_shower": true, "amenity_electricity": false}'::jsonb) $$, 'campsite takes amenities');
select throws_ok($$ select private.validate_place_attributes('museum', '{"amenity_shower": true}'::jsonb) $$, '23514', null, 'not for museums');
select throws_ok($$ select private.validate_place_attributes('campsite', '{"amenity_shower": "yes"}'::jsonb) $$, '23514', null, 'yes/no only');

select * from finish();
rollback;
