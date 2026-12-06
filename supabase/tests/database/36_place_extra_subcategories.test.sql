begin;
\ir helpers.psql
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-0000000000ad', 'denetci', 'Denetçi', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');

create function pg_temp.photo(n text) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('storage_path', auth.uid()::text || '/' || n || '.jpg',
    'thumb_path', auth.uid()::text || '/' || n || '_t.jpg', 'width', 10, 'height', 10)) $$;

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
-- Primary "viewpoint" (nature) + extra "campsite" (accommodation): accommodation attributes become allowed.
select lives_ok($$ select public.admin_add_place('Tepe Kamp', 'viewpoint', 30.5, 36.5, 'site_visit', pg_temp.photo('p1'), '',
  '{"caravan_suitable": true}'::jsonb, 'public', null, array['campsite', 'caravan_park', 'campsite', 'viewpoint']) $$,
  'admin adds a place with extra subcategories and their attributes');
select is((select extra_subcategories from public.places where name = 'Tepe Kamp'), array['campsite', 'caravan_park'],
  'extras are de-duplicated, sorted and never repeat the primary');
select is((select subcategory from public.places where name = 'Tepe Kamp'), 'viewpoint', 'primary stays the map icon');
select throws_ok($$ select public.admin_add_place('Sadece Tepe', 'viewpoint', 30.6, 36.6, 'site_visit', pg_temp.photo('p2'), '',
  '{"caravan_suitable": true}'::jsonb) $$, '23514', null, 'attributes of an unselected category are still refused');
select throws_ok($$ select public.admin_add_place('Bilinmeyen', 'viewpoint', 30.7, 36.7, 'site_visit', pg_temp.photo('p3'), '',
  '{}'::jsonb, 'public', null, array['no_such_thing']) $$, '23514', null, 'unknown extra subcategory refused');
select throws_ok($$ select public.admin_add_place('Çok', 'viewpoint', 30.8, 36.8, 'site_visit', pg_temp.photo('p4'), '',
  '{}'::jsonb, 'public', null, array['campsite', 'caravan_park', 'lodging', 'waterfall', 'lake']) $$, '23514', null, 'at most 4 extras');
select is((public.place_detail((select id from public.places where name = 'Tepe Kamp')) -> 'extra_subcategories'),
  '["campsite", "caravan_park"]'::jsonb, 'place detail returns the extras');
select is((select extra_subcategories from public.places_in_view(30, 36, 31, 37) where id = (select id from public.places where name = 'Tepe Kamp')),
  array['campsite', 'caravan_park'], 'map points carry the extras (for filters)');

-- Suggestion → approval keeps the extras.
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.suggest_place('Şelale Kamp', 'waterfall', 31.1, 37.1, pg_temp.photo('s1'), 'traveler', '',
  '{"caravan_suitable": false}'::jsonb, 'public', null, array['wild_camping']) $$, 'traveler suggests with an extra subcategory');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_claim_submission((select id from public.place_submissions where name = 'Şelale Kamp'));
select lives_ok($$ select public.admin_review_submission((select id from public.place_submissions where name = 'Şelale Kamp'), 'approve') $$, 'admin approves');
select is((select extra_subcategories from public.places where name = 'Şelale Kamp'), array['wild_camping'], 'approved place keeps the extras');
select tests.as_anon();
select throws_ok($$ select public.suggest_place('Anonim', 'waterfall', 31.2, 37.2, pg_temp.photo('s2'), 'traveler', '', '{}'::jsonb, 'public', null, array['campsite']) $$,
  '42501', null, 'guests cannot suggest');

select * from finish();
rollback;
