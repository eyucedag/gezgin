begin;
\ir helpers.psql
select plan(7);
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem I.', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-00000000000c', 'admin');
insert into public.place_submissions (id, status, name, subcategory, location, source_kind, source_name) values
  ('93000000-0000-4000-8000-000000000001', 'pending_review', 'Eski ad', 'campsite',
   extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'open_data', 'OSM'),
  ('93000000-0000-4000-8000-000000000002', 'approved', 'Onaylı', 'campsite',
   extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'open_data', 'OSM');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.admin_update_submission('93000000-0000-4000-8000-000000000001', 'Yeni ad', 'campsite', '', '{}', 'public', '{}') $$, '42501', null, 'non-admins cannot');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select lives_ok($$ select public.admin_update_submission('93000000-0000-4000-8000-000000000001', '  Yeni ad ', 'campsite', 'Açıklama', '{}', 'approximate', '{}') $$, 'admin edits');
select is((select name from public.place_submissions where id = '93000000-0000-4000-8000-000000000001'), 'Yeni ad', 'name saved trimmed');
select is((select sensitivity::text from public.place_submissions where id = '93000000-0000-4000-8000-000000000001'), 'approximate', 'sensitivity saved');
select is((select status::text from public.place_submissions where id = '93000000-0000-4000-8000-000000000001'), 'pending_review', 'status unchanged');
select throws_ok($$ select public.admin_update_submission('93000000-0000-4000-8000-000000000002', 'X yeri', 'campsite', '', '{}', 'public', '{}') $$, '23514', null, 'decided suggestions are locked');
select throws_ok($$ select public.admin_update_submission('93000000-0000-4000-8000-000000000001', 'Yeni ad', 'no_such_sub', '', '{}', 'public', '{}') $$, '23514', null, 'unknown subcategory refused');
select * from finish();
rollback;
