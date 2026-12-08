begin;
\ir helpers.psql
select plan(3);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000003a1', 'stopdates@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values ('00000000-0000-4000-8000-0000000003a1', 'tarihli', 'T', '{tent}');
select tests.as_user('00000000-0000-4000-8000-0000000003a1');

select lives_ok($$ select public.save_route(null, 'Dates', 'walking', '2027-05-01', '2027-05-09', '',
  '[{"name":"A","lng":30,"lat":40,"starts_on":"2027-05-01","ends_on":"2027-05-03"},{"name":"B","lng":31,"lat":40}]'::jsonb) $$,
  'stops are saved with optional dates');
select is((select starts_on::text || '/' || ends_on::text from public.route_stops where name = 'A'), '2027-05-01/2027-05-03', 'dates are stored');
select throws_ok($$ select public.save_route(null, 'Bad', 'walking', null, null, '',
  '[{"name":"A","lng":30,"lat":40,"starts_on":"2027-05-05","ends_on":"2027-05-03"}]'::jsonb) $$,
  '23514', null, 'an end before the start is rejected');

select * from finish();
rollback;
