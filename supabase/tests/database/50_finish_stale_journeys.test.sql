begin;
\ir helpers.psql
select plan(4);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}');
insert into public.routes (id, owner_id, title) values ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Likya');
insert into public.route_members (route_id, user_id, status) values ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000b', 'accepted');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.start_journey('71000000-0000-4000-8000-00000000000a', '70000000-0000-4000-8000-000000000001', true, now());
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.start_journey('71000000-0000-4000-8000-0000000000b1', '70000000-0000-4000-8000-000000000001', true, now() - interval '1 hour');
select public.start_journey('71000000-0000-4000-8000-0000000000b2', null, true, now());

select is(public.finish_stale_journeys(array['71000000-0000-4000-8000-0000000000b2']::uuid[]), 1, 'finishes my open journeys the device does not know');
reset role;
select is((select status from public.journeys where id = '71000000-0000-4000-8000-0000000000b1'), 'finished', 'the orphan is finished');
select is((select status from public.journeys where id = '71000000-0000-4000-8000-0000000000b2'), 'active', 'the one the device has is kept');
select is((select status from public.journeys where id = '71000000-0000-4000-8000-00000000000a'), 'active', 'others'' journeys are not touched');

select * from finish();
