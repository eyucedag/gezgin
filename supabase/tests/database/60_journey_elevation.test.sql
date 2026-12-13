begin;
\ir helpers.psql
select plan(5);
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.start_journey('90000000-0000-4000-8000-000000000001', null, true, now());
select lives_ok($$ select public.set_journey_elevation('90000000-0000-4000-8000-000000000001', 420, 380) $$, 'owner sets elevation totals');
select is((select (ascent_m, descent_m)::text from public.journeys), '(420,380)', 'stored');
select public.set_journey_elevation('90000000-0000-4000-8000-000000000001', -5, 2000000);
select is((select (ascent_m, descent_m)::text from public.journeys), '(0,1000000)', 'values are clamped');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select throws_ok($$ select public.set_journey_elevation('90000000-0000-4000-8000-000000000001', 1, 1) $$, 'P0002', null, 'others cannot change it');
select tests.as_anon();
select throws_ok($$ select public.set_journey_elevation('90000000-0000-4000-8000-000000000001', 1, 1) $$, '42501', null, 'guests cannot');
select * from finish();
rollback;
