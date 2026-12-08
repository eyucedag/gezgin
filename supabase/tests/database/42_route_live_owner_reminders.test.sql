begin;
\ir helpers.psql
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem', '{car}');
insert into public.routes (id, owner_id, title, starts_on) values
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Likya', date '2027-01-10');
insert into public.route_members (route_id, user_id, status) values
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000b', 'accepted'),
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000c', 'invited');

-- Live positions on a route journey
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is(public.update_my_location(30, 40), false, 'no position kept without a journey or share');
select public.start_journey('71000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', true, now());
select is(public.update_my_location(30, 40), true, 'position kept while on a route journey');
select is((select count(*)::int from public.my_active_route_ids()), 1, 'the route is active');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.route_live_locations('70000000-0000-4000-8000-000000000001')), 0, 'a member not on the journey sees nobody');
select is((select count(*)::int from public.my_active_route_ids()), 1, 'the member sees the route as active');
select public.start_journey('71000000-0000-4000-8000-000000000002', '70000000-0000-4000-8000-000000000001', true, now());
select public.update_my_location(31, 41);
select is((select username from public.route_live_locations('70000000-0000-4000-8000-000000000001')), 'ayse', 'after joining, the member sees the owner');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select username from public.route_live_locations('70000000-0000-4000-8000-000000000001')), 'bora', 'the owner sees the member');
select public.update_journey('71000000-0000-4000-8000-000000000001', 'finished', 0, 0, 0);
reset role;
select is((select count(*)::int from public.last_locations where owner_id = '00000000-0000-4000-8000-00000000000a'), 0, 'finishing removes the stored position');

select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.route_live_locations('70000000-0000-4000-8000-000000000001')), 0, 'an invited-only user sees nobody');

-- Ownership transfer
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.transfer_route_owner('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000c') $$, 'P0002', null, 'cannot hand over to an invited-only user');
select public.transfer_route_owner('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000b');
reset role;
select is((select owner_id::text || ':' || (select count(*) from public.route_members m where m.route_id = r.id and m.user_id = '00000000-0000-4000-8000-00000000000b')
           from public.routes r where id = '70000000-0000-4000-8000-000000000001'),
          '00000000-0000-4000-8000-00000000000b:0', 'new owner set, no longer a member; old owner left');

-- Reminders: 3 days before → new owner only (old owner left; invited user excluded)
select is(private.send_route_reminders(date '2027-01-07'), 1, 'reminder for the participants 3 days before');

select * from finish();
