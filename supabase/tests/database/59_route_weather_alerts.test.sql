begin;
\ir helpers.psql
select plan(8);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{car}');
insert into public.routes (id, owner_id, title, starts_on) values
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Likya', '2026-12-21'),
  ('70000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-00000000000a', 'Uzak', '2026-12-30'),
  ('70000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-00000000000a', 'Duraksız', '2026-12-21');
insert into public.route_stops (route_id, position, name, lng, lat) values
  ('70000000-0000-4000-8000-000000000001', 1, 'Başlangıç', 30.5, 36.5),
  ('70000000-0000-4000-8000-000000000001', 2, 'Son', 31, 37),
  ('70000000-0000-4000-8000-000000000002', 1, 'Başlangıç', 30.5, 36.5);
insert into public.route_members (route_id, user_id, status) values
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000b', 'accepted'),
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000c', 'invited');

select is((select (route_id, lat, lng)::text from public.weather_alert_targets('2026-12-19')), '(70000000-0000-4000-8000-000000000001,36.5,30.5)', 'only the near route with a located stop, using its first stop');
select is((select count(*)::int from public.weather_alert_targets('2026-12-22')), 0, 'already started routes are not upcoming');

select is(public.record_weather_alert('70000000-0000-4000-8000-000000000001', '2026-12-21', 'wind', '2026-12-19'), 2, 'owner and accepted member are notified');
select is((select count(*)::int from public.notifications where type = 'route_weather_alert' and user_id = '00000000-0000-4000-8000-00000000000c'), 0, 'invited (not accepted) people are not');
select is((select data ->> 'weather' || ':' || (data ->> 'days') from public.notifications where user_id = '00000000-0000-4000-8000-00000000000b'), 'wind:2', 'kind and days left stored');
select is(public.record_weather_alert('70000000-0000-4000-8000-000000000001', '2026-12-21', 'rain', '2026-12-19'), 0, 'only one alert per route and day');
select is((select count(*)::int from public.weather_alert_targets('2026-12-19')), 0, 'alerted routes leave the target list');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.record_weather_alert('70000000-0000-4000-8000-000000000001', '2026-12-21', 'wind') $$, '42501', null, 'users cannot trigger alerts');

select * from finish();
rollback;
