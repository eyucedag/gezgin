begin;
\ir helpers.psql
select plan(20);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_create_place('Şelale Kampı', 'campsite', 30.50, 36.50, 'site_visit', 'Ziyaret');
select public.admin_create_place('Çeşme', 'water', 30.51, 36.51, 'site_visit', 'Ziyaret');
select public.admin_create_place('Gizli Mağara', 'cave', 30.52, 36.52, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'restricted');

-- Saved / visited
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ insert into public.saved_places (user_id, place_id) select '00000000-0000-4000-8000-00000000000a', id from public.places where name = 'Şelale Kampı' $$,
  'user can save a place');
select throws_ok($$ insert into public.saved_places (user_id, place_id) select '00000000-0000-4000-8000-00000000000b', id from public.places where name = 'Şelale Kampı' $$,
  '42501', null, 'cannot save on behalf of someone else');
select lives_ok($$ insert into public.visited_places (user_id, place_id) select '00000000-0000-4000-8000-00000000000a', id from public.places where name = 'Çeşme' $$,
  'user can mark visited');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.saved_places), 0, 'saved places are private');
select is((select count(*)::int from public.visited_places), 0, 'visited places are private');

-- Reviews
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.upsert_review((select id from public.places where name = 'Şelale Kampı'), 5::smallint, 'Harika') $$, 'user can review');
select lives_ok($$ select public.upsert_review((select id from public.places where name = 'Şelale Kampı'), 4::smallint, 'Güzel') $$, 'second review updates the first');
select throws_ok($$ select public.upsert_review((select id from public.places where name = 'Şelale Kampı'), 6::smallint) $$, '23514', null, 'rating must be 1–5');
select throws_ok($$ insert into public.place_reviews (place_id, user_id, rating) select id, '00000000-0000-4000-8000-00000000000a', 1 from public.places limit 1 $$,
  '42501', null, 'reviews only through the RPC');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.upsert_review((select id from public.places where name = 'Şelale Kampı'), 2::smallint);
select tests.as_anon();
select is((select (rating_avg, rating_count)::text from public.place_rating((select id from public.places_in_view(25, 35, 45, 43) where subcategory = 'campsite'))),
  '(3.0,2)', 'rating summary averages one review per user');
select is((select count(*)::int from public.place_reviews), 2, 'guests can read reviews');

-- Condition reports
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.report_condition((select id from public.places where name = 'Çeşme'), 'dry', 'Su akmıyor') $$, 'user reports a condition');
select tests.as_superuser();
update public.place_condition_reports set expires_at = now() - interval '1 day' where note = 'Su akmıyor';
insert into public.place_condition_reports (place_id, user_id, condition) select id, '00000000-0000-4000-8000-00000000000a', 'crowded' from public.places where name = 'Çeşme';
select tests.as_anon();
select is((select array_agg(condition::text) from public.place_condition_reports), array['crowded'], 'only active condition reports are public');

-- Wrong-info reports
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.report_place((select id from public.places where name = 'Çeşme'), 'wrong_location', 'Biraz daha kuzeyde') $$, 'user reports wrong info');
select throws_ok($$ select public.admin_set_place_report_status((select id from public.place_reports limit 1), 'resolved') $$, '42501', null, 'user cannot resolve reports');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select is((select count(*)::int from public.notifications where type = 'admin_new_place_report'), 1, 'admins are notified');
select lives_ok($$ select public.admin_set_place_report_status((select id from public.place_reports limit 1), 'resolved') $$, 'admin resolves report');

-- Search & nearby (restricted place never appears)
select tests.as_anon();
select is((select name from public.search_places('selale')), 'Şelale Kampı', 'search ignores Turkish accents and case');
select is((select count(*)::int from public.search_places('gizli')), 0, 'restricted places are not searchable');
select is((select array_agg(name order by distance_m) from public.nearby_places(30.501, 36.501)), array['Şelale Kampı', 'Çeşme'], 'nearby places sorted by distance, restricted excluded');

select * from finish();
rollback;
