begin;
\ir helpers.psql
select plan(13);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
insert into public.profiles (id, username, display_name, travel_styles, visibility, show_travel_stats) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public', true),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'private', true),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}', 'public', false);

truncate public.admin_areas;
insert into public.admin_areas (code, level, country_code, name_tr, geom) values
  ('TUR', 0, 'TUR', 'Türkiye', extensions.st_multi(extensions.st_makeenvelope(26, 36, 45, 42, 4326))),
  ('TR-34', 1, 'TUR', 'İstanbul', extensions.st_multi(extensions.st_makeenvelope(28, 40.8, 29.9, 41.6, 4326)));

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_create_place('Kadıköy Çeşmesi', 'water', 29.03, 41.0, 'site_visit', 'Ziyaret');

select tests.as_superuser();
insert into public.journeys (id, owner_id, status, started_at, finished_at, distance_m) values
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000000a', 'finished', now() - interval '3 hours', now() - interval '2 hours', 12000),
  ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-00000000000a', 'finished', now() - interval '2 hours', now() - interval '1 hour', 8000),
  ('00000000-0000-4000-8000-0000000000f3', '00000000-0000-4000-8000-00000000000a', 'active', now(), null, 99000),
  ('00000000-0000-4000-8000-0000000000f4', '00000000-0000-4000-8000-00000000000c', 'finished', now() - interval '2 hours', now() - interval '1 hour', 5000);
insert into public.visited_places (user_id, place_id) select '00000000-0000-4000-8000-00000000000a', id from public.places where name = 'Kadıköy Çeşmesi';

-- Badge metrics
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select (journeys, distance_km, visited, provinces, reviews, contributions)::text from public.profile_badge_metrics('00000000-0000-4000-8000-00000000000a')),
  '(2,20,1,1,0,0)', 'my metrics count finished journeys only, in whole km, plus visited places and provinces');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profile_badge_metrics('00000000-0000-4000-8000-00000000000a')), 1, 'others see a public profile''s metrics');
select is((select count(*)::int from public.profile_badge_metrics('00000000-0000-4000-8000-00000000000b')), 0, 'a private profile stays hidden from non-followers');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select count(*)::int from public.profile_badge_metrics('00000000-0000-4000-8000-00000000000c')), 0, 'statistics turned off hide the badges from others');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select journeys from public.profile_badge_metrics('00000000-0000-4000-8000-00000000000c')), 1, 'but the owner still sees their own');
select tests.as_anon();
select throws_ok($$ select * from public.profile_badge_metrics('00000000-0000-4000-8000-00000000000a') $$, '42501', null, 'guests cannot read badges');

-- Goals
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ insert into public.user_goals (user_id, metric, period, target) values ('00000000-0000-4000-8000-00000000000a', 'distance_km', 'year', 15) $$, 'user sets a goal');
select throws_ok($$ insert into public.user_goals (user_id, metric, period, target) values ('00000000-0000-4000-8000-00000000000a', 'distance_km', 'year', 20) $$, '23505', null, 'one goal per metric and period');
select throws_ok($$ insert into public.user_goals (user_id, metric, period, target) values ('00000000-0000-4000-8000-00000000000a', 'journeys', 'month', 0) $$, '23514', null, 'target must be positive');
select throws_ok($$ insert into public.user_goals (user_id, metric, period, target) values ('00000000-0000-4000-8000-00000000000b', 'journeys', 'month', 3) $$, '42501', null, 'cannot set a goal for someone else');
select is((select (metric, target, progress)::text from public.my_goal_progress()), '(distance_km,15,20)', 'progress counts this year''s finished journeys');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.user_goals), 0, 'goals are private');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select jsonb_array_length(public.export_my_data() -> 'goals')), 1, 'the data export includes goals');

select * from finish();
rollback;
