begin;
\ir helpers.psql
select plan(23);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');

-- Catalog
select tests.as_anon();
select ok((select count(*) from public.categories where active) = 5, 'guests can read the 5 active categories');
select ok((select count(*) from public.subcategories where category = 'work' and active) = 0, 'v2 work subcategories are inactive');
select ok((select count(*) from public.subcategories where category = 'emergency' and active) = 5, 'emergency category is open with 5 safety subcategories');

-- Only admins can add places
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.admin_create_place('Çeşme', 'water', 29.0, 41.0, 'site_visit', 'Kendi ziyaretim') $$,
  '42501', null, 'regular user cannot add places directly');
select throws_ok($$ insert into public.places (subcategory, category, name, location, origin)
  values ('water', 'travel_needs', 'x', 'SRID=4326;POINT(29 41)', 'staff') $$, '42501', null, 'no direct inserts into places');

select tests.as_anon();
select throws_ok($$ select public.admin_create_place('Çeşme', 'water', 29.0, 41.0, 'site_visit', 'Kendi ziyaretim') $$,
  '42501', null, 'guest cannot call admin_create_place');

-- Admin path
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select lives_ok($$ select public.admin_create_place('Kamp Alanı', 'campsite', 30.5, 36.5, 'site_visit', 'Kendi ziyaretim',
  'Gölgeli, sessiz', '{"fee":"free","caravan_suitable":true}'::jsonb) $$, 'admin can add a place');
select is((select category from public.places where name = 'Kamp Alanı'), 'accommodation', 'category is derived from subcategory');
select is((select origin::text from public.places where name = 'Kamp Alanı'), 'staff', 'site visit → origin staff');
select is((select count(*)::int from public.moderation_logs where action = 'admin_create_place'), 1, 'place creation is audited');

select throws_ok($$ select public.admin_create_place('X Yer', 'campsite', 30.5, 36.5, 'site_visit', 'Ziyaret', '', '{"potability":"potable"}'::jsonb) $$,
  '23514', null, 'attribute not allowed for this subcategory is rejected');
select throws_ok($$ select public.admin_create_place('X Yer', 'campsite', 30.5, 36.5, 'site_visit', 'Ziyaret', '', '{"fee":"maybe"}'::jsonb) $$,
  '23514', null, 'invalid enum value is rejected');
select throws_ok($$ select public.admin_create_place('X Yer', 'agriculture', 30.5, 36.5, 'site_visit', 'Ziyaret') $$,
  '23514', null, 'inactive (v2) subcategory is rejected');

-- Potable water needs an official source. The check is deferred to commit; SET CONSTRAINTS ... IMMEDIATE
-- runs pending checks right after the call, inside throws_ok/lives_ok's subtransaction.
select throws_ok($$ select public.admin_create_place('Köy Çeşmesi', 'water', 29.0, 41.0, 'site_visit', 'Ziyaret', '', '{"potability":"potable"}'::jsonb);
                   set constraints all immediate $$,
  '23514', null, 'potable water without an official source is rejected');
select lives_ok($$ select public.admin_create_place('Belediye Çeşmesi', 'water', 29.01, 41.01, 'municipality', 'X Belediyesi', '', '{"potability":"potable"}'::jsonb, 'public', 'https://example.gov.tr');
                  set constraints all immediate; set constraints all deferred $$,
  'potable water with an official source is accepted');
select is((select verification_level::text from public.places where name = 'Belediye Çeşmesi'), 'official', 'official source → official verification');

-- Visibility rules
select public.admin_create_place('Yaklaşık Yer', 'viewpoint', 32.123456, 39.987654, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'approximate');
select public.admin_create_place('Gizli Yuva', 'other_nature', 33.0, 38.0, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'restricted');

select tests.as_anon();
select is((select count(*)::int from public.places_in_view(25, 35, 45, 43)), 3, 'map query returns published, non-restricted places only');
select ok((select abs(lng - 32.123456) > 0.001 and abs(lng - 32.12) < 0.0051
           from public.places_in_view(25, 35, 45, 43) where subcategory = 'viewpoint'),
  'approximate place coordinates are snapped to ~1 km');
select throws_ok($$ select count(*) from public.places $$, '42501', null, 'guests cannot read the places table (icons only via places_in_view)');
select throws_ok($$ select public.place_detail((select id from public.places_in_view(25, 35, 45, 43) where subcategory = 'water')) $$, '42501', null,
  'guests see map icons only, not place details');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is(public.place_detail((select id from public.places_in_view(25, 35, 45, 43) where subcategory = 'water'))->>'has_official_source', 'true',
  'detail exposes official-source flag');

-- Archive
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.admin_archive_place((select id from public.places_in_view(25, 35, 45, 43) limit 1)) $$,
  '42501', null, 'regular user cannot archive places');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_archive_place((select id from public.places where name = 'Kamp Alanı'));
select tests.as_anon();
select is((select count(*)::int from public.places_in_view(25, 35, 45, 43) where subcategory = 'campsite'), 0, 'archived places disappear from the map');

select * from finish();
rollback;
