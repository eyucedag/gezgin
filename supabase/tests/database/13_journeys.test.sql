begin;
\ir helpers.psql
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.start_journey('10000000-0000-4000-8000-000000000001', null, true, now()) $$, 'start a free journey');
select lives_ok($$ select public.start_journey('10000000-0000-4000-8000-000000000001', null, true, now()) $$, 'starting again is a no-op (retried upload)');
select lives_ok($$ select public.append_journey_points('10000000-0000-4000-8000-000000000001',
  '[{"seq":0,"t":"2026-12-02T08:00:00Z","lng":29.1,"lat":36.5,"acc":8},{"seq":1,"t":"2026-12-02T08:01:00Z","lng":29.101,"lat":36.501,"acc":6}]') $$, 'append points');
select public.append_journey_points('10000000-0000-4000-8000-000000000001', '[{"seq":1,"t":"2026-12-02T08:01:00Z","lng":29.101,"lat":36.501,"acc":6}]');
select is((select count(*)::int from public.journey_points), 2, 'a re-sent point is not duplicated');
select lives_ok($$ select public.update_journey('10000000-0000-4000-8000-000000000001', 'finished', 145, 60, 0, now()) $$, 'finish with totals');
select is((select (status, distance_m)::text from public.journeys), '(finished,145)', 'totals stored');
select public.update_journey('10000000-0000-4000-8000-000000000001', 'active', 999, 1, 0);
select is((select status from public.journeys), 'finished', 'a finished journey cannot be reopened');

-- Not keeping the track
select public.start_journey('10000000-0000-4000-8000-000000000002', null, false, now());
select public.append_journey_points('10000000-0000-4000-8000-000000000002', '[{"seq":0,"t":"2026-12-02T09:00:00Z","lng":29.2,"lat":36.6}]');
select is((select count(*)::int from public.journey_points where journey_id = '10000000-0000-4000-8000-000000000002'), 0, 'no track stored when the user opted out');
select lives_ok($$ select public.delete_journey('10000000-0000-4000-8000-000000000001', true) $$, 'delete only the track');
select is((select count(*)::int from public.journey_points), 0, 'track deleted, totals kept');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.journeys), 0, 'journeys are private');

select * from finish();
rollback;
