begin;
\ir helpers.psql
select plan(5);
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem I.', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-00000000000c', 'admin');
insert into public.places (id, subcategory, category, name, location, origin)
values ('94000000-0000-4000-8000-000000000001', 'campsite', 'camp', 'Eski yer',
        extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'staff');
insert into public.place_submissions (id, status, name, subcategory, location, source_kind, source_name, resulting_place_id) values
  ('93000000-0000-4000-8000-000000000011', 'approved', 'Eski yer', 'campsite',
   extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'open_data', 'OSM', '94000000-0000-4000-8000-000000000001'),
  ('93000000-0000-4000-8000-000000000012', 'pending_review', 'Bekleyen', 'campsite',
   extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'open_data', 'OSM', null);

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.admin_update_approved_submission('93000000-0000-4000-8000-000000000011', 'Yeni yer', 'campsite', '', '{}', 'public', '{}') $$, '42501', null, 'non-admins cannot');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select lives_ok($$ select public.admin_update_approved_submission('93000000-0000-4000-8000-000000000011', 'Yeni yer', 'campsite', 'Metin', '{}', 'public', '{}') $$, 'admin edits');
select is((select name from public.places where id = '94000000-0000-4000-8000-000000000001'), 'Yeni yer', 'place updated');
select is((select name from public.place_submissions where id = '93000000-0000-4000-8000-000000000011'), 'Yeni yer', 'record updated');
select throws_ok($$ select public.admin_update_approved_submission('93000000-0000-4000-8000-000000000012', 'Başka', 'campsite', '', '{}', 'public', '{}') $$, '23514', null, 'only approved ones');
select * from finish();
rollback;
