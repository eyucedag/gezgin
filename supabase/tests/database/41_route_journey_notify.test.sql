begin;
\ir helpers.psql
select plan(5);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem', '{car}');
insert into public.routes (id, owner_id, title) values ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Likya');
insert into public.route_members (route_id, user_id, status) values
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000b', 'accepted'),
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000c', 'invited');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.start_journey('71000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', true, now());
select public.start_journey('71000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', true, now());
reset role;
select is((select count(*)::int from public.notifications where type = 'route_journey_started' and user_id = '00000000-0000-4000-8000-00000000000b'), 1, 'accepted member notified once (retries do not repeat)');
select is((select count(*)::int from public.notifications where type = 'route_journey_started' and user_id <> '00000000-0000-4000-8000-00000000000b'), 0, 'starter and invited-only user not notified');
select is((select data ->> 'username' from public.notifications where type = 'route_journey_started'), 'ayse', 'payload names the starter');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select lives_ok($$ select public.start_journey('71000000-0000-4000-8000-000000000002', '70000000-0000-4000-8000-000000000001', true, now()) $$, 'accepted member can start a journey on the route');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select throws_ok($$ select public.start_journey('71000000-0000-4000-8000-000000000003', '70000000-0000-4000-8000-000000000001', true, now()) $$, 'P0002', null, 'invited-only user cannot');

select * from finish();
