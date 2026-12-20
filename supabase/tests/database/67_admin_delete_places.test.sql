begin;
\ir helpers.psql
select plan(12);
insert into auth.users (id, email) values
  ('97000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('97000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('97000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('97000000-0000-4000-8000-00000000000c', 'cem', 'Cem I.', '{car}');
insert into public.user_roles (user_id, role) values ('97000000-0000-4000-8000-00000000000c', 'admin');

-- 1 plain bulk place (deletable), 2 saved by a user, 3 user-submitted, 4 merge target, 5 merged source of 4
insert into public.places (id, subcategory, category, name, location, origin) values
  ('97100000-0000-4000-8000-000000000001', 'campsite', 'camp', 'Silinecek', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'staff'),
  ('97100000-0000-4000-8000-000000000002', 'campsite', 'camp', 'Kaydedilmiş', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'staff'),
  ('97100000-0000-4000-8000-000000000003', 'campsite', 'camp', 'Kullanıcı yeri', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'staff'),
  ('97100000-0000-4000-8000-000000000004', 'campsite', 'camp', 'Birleşme hedefi', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'staff');
insert into public.saved_places (user_id, place_id) values ('97000000-0000-4000-8000-00000000000a', '97100000-0000-4000-8000-000000000002');
insert into public.places (id, subcategory, category, name, location, origin, status, merged_into_id) values
  ('97100000-0000-4000-8000-000000000005', 'campsite', 'camp', 'Birleşen', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'staff', 'merged', '97100000-0000-4000-8000-000000000004');
insert into public.place_submissions (id, status, name, subcategory, location, source_kind, source_name, submitter_id, resulting_place_id) values
  ('97200000-0000-4000-8000-000000000001', 'approved', 'Silinecek', 'campsite', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'open_data', 'OSM', null, '97100000-0000-4000-8000-000000000001'),
  ('97200000-0000-4000-8000-000000000002', 'approved', 'Kaydedilmiş', 'campsite', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'open_data', 'OSM', null, '97100000-0000-4000-8000-000000000002'),
  ('97200000-0000-4000-8000-000000000003', 'approved', 'Kullanıcı yeri', 'campsite', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'traveler', 'Ayşe', '97000000-0000-4000-8000-00000000000a', '97100000-0000-4000-8000-000000000003'),
  ('97200000-0000-4000-8000-000000000004', 'approved', 'Birleşme hedefi', 'campsite', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'open_data', 'OSM', null, '97100000-0000-4000-8000-000000000004');
insert into public.place_photos (submission_id, place_id, storage_path, thumb_path, width, height, status, stayed_declared, added_with_place) values
  ('97200000-0000-4000-8000-000000000001', '97100000-0000-4000-8000-000000000001', 'x/del.jpg', 'x/del_t.jpg', 800, 600, 'approved', false, true);

select tests.as_user('97000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.admin_delete_places(array['97100000-0000-4000-8000-000000000001']::uuid[]) $$, '42501', null, 'non-admin refused');
select tests.as_anon();
select throws_ok($$ select public.admin_delete_places(array['97100000-0000-4000-8000-000000000001']::uuid[]) $$, '42501', null, 'anon refused');
select tests.as_user('97000000-0000-4000-8000-00000000000c');
select is(
  public.admin_delete_places(array['97100000-0000-4000-8000-000000000001', '97100000-0000-4000-8000-000000000002', '97100000-0000-4000-8000-000000000003', '97100000-0000-4000-8000-000000000004']::uuid[]),
  array['97100000-0000-4000-8000-000000000001']::uuid[],
  'only the unused bulk place is deleted');
select is((select count(*)::int from public.places where id = '97100000-0000-4000-8000-000000000001'), 0, 'place gone');
select is((select count(*)::int from public.place_submissions where id = '97200000-0000-4000-8000-000000000001'), 0, 'its suggestion gone');
select is((select count(*)::int from public.place_photos where place_id = '97100000-0000-4000-8000-000000000001'), 0, 'its photo rows gone');
select is((select count(*)::int from public.places where id = '97100000-0000-4000-8000-000000000002'), 1, 'saved place stays');
select is((select count(*)::int from public.places where id = '97100000-0000-4000-8000-000000000003'), 1, 'user-submitted place stays');
select is((select count(*)::int from public.places where id = '97100000-0000-4000-8000-000000000004'), 1, 'merge target stays');
select is((select count(*)::int from public.moderation_logs where entity_id = '97100000-0000-4000-8000-000000000001' and action = 'admin_delete_place' and note = 'Silinecek'), 1, 'deletion logged');
select is((select count(*)::int from public.moderation_logs where action = 'admin_delete_place'), 1, 'nothing else logged');
select is(public.admin_delete_places(array[]::uuid[]), '{}'::uuid[], 'empty list deletes nothing');
select * from finish();
rollback;
