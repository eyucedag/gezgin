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
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem', '{car}');
insert into public.routes (id, owner_id, title) values
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Likya'),
  ('70000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-00000000000a', 'Kapadokya');
insert into public.route_members (route_id, user_id, status) values
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000b', 'accepted'),
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000c', 'accepted'),
  ('70000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-00000000000b', 'accepted');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.start_journey('71000000-0000-4000-8000-00000000000a', '70000000-0000-4000-8000-000000000001', true, now());
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.start_journey('71000000-0000-4000-8000-00000000000b', '70000000-0000-4000-8000-000000000001', true, now());
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select public.start_journey('71000000-0000-4000-8000-00000000000c', '70000000-0000-4000-8000-000000000001', true, now());

-- A member finishing ends only their own journey.
select public.update_journey('71000000-0000-4000-8000-00000000000c', 'finished', 100, 60, 0);
reset role;
select is((select status from public.journeys where id = '71000000-0000-4000-8000-00000000000b'), 'active', 'a member finishing leaves the others running');
select is((select status from public.journeys where id = '71000000-0000-4000-8000-00000000000a'), 'active', 'and the owner''s');

-- The owner finishing ends everyone's.
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.update_journey('71000000-0000-4000-8000-00000000000a', 'finished', 500, 300, 1);
reset role;
select is((select status from public.journeys where id = '71000000-0000-4000-8000-00000000000b'), 'finished', 'the owner finishing ends the members'' journeys');
select is((select count(*)::int from public.notifications where type = 'route_journey_ended'), 1, 'only the member still on the route is notified');
select is((select array[(select count(*)::int from public.my_active_route_ids())]), array[0], 'no longer active') from (select tests.as_user('00000000-0000-4000-8000-00000000000b')) x;

-- The ended member's device still sends its final totals.
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select lives_ok($$ select public.update_journey('71000000-0000-4000-8000-00000000000b', 'finished', 800, 400, 2) $$, 'final totals after the owner ended it');
reset role;
select is((select distance_m from public.journeys where id = '71000000-0000-4000-8000-00000000000b'), 800, 'totals kept');

-- The owner discarding a running journey also ends it for everyone.
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.start_journey('71000000-0000-4000-8000-0000000000b2', '70000000-0000-4000-8000-000000000002', true, now());
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.start_journey('71000000-0000-4000-8000-0000000000a2', '70000000-0000-4000-8000-000000000002', true, now());
select public.delete_journey('71000000-0000-4000-8000-0000000000a2');
reset role;
select is((select status from public.journeys where id = '71000000-0000-4000-8000-0000000000b2'), 'finished', 'owner discarding ends the others too');

select * from finish();
