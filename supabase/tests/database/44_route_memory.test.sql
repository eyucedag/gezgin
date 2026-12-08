begin;
\ir helpers.psql
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}');
insert into public.routes (id, owner_id, title, mode, starts_on, ends_on) values
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Likya', 'hiking', date '2027-05-01', date '2027-05-07');
insert into public.route_stops (route_id, position, name, lng, lat) values
  ('70000000-0000-4000-8000-000000000001', 0, 'Fethiye', 29.1, 36.6),
  ('70000000-0000-4000-8000-000000000001', 1, 'Kaş', 29.6, 36.2);
insert into public.journeys (id, owner_id, route_id, status, started_at, finished_at, distance_m, moving_s) values
  ('71000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', '70000000-0000-4000-8000-000000000001', 'finished', now() - interval '2 days', now(), 42000, 36000);

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.create_route_memory('70000000-0000-4000-8000-000000000001', '{dates,distance,line,stops}', 'Harikaydı') $$, 'a card without photos');
select is((select route_card - 'line' from public.profile_posts('00000000-0000-4000-8000-00000000000a')),
          '{"title": "Likya", "starts_on": "2027-05-01", "ends_on": "2027-05-07", "stop_count": 2, "distance_m": 42000}'::jsonb, 'only the chosen details');
select is((select jsonb_array_length(route_card -> 'line') from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 2, 'the line through the stops');
select throws_ok($$ select public.create_route_memory('70000000-0000-4000-8000-000000000001', '{notes}') $$, '23514', null, 'unknown fields are refused');
select is((select count(*)::int from public.following_feed() where route_card is not null), 1, 'appears in the feed');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select throws_ok($$ select public.create_route_memory('70000000-0000-4000-8000-000000000001', '{dates}') $$, 'P0002', null, 'only people of the route');

select * from finish();
