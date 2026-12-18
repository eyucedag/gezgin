begin;
\ir helpers.psql
select plan(9);
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem I.', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-00000000000c', 'admin');
insert into public.place_submissions (id, status, name, subcategory, location, source_kind, source_name, submitter_id) values
  ('95000000-0000-4000-8000-000000000001', 'pending_review', 'Toplu', 'campsite',
   extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'open_data', 'OSM', null),
  ('95000000-0000-4000-8000-000000000002', 'pending_review', 'Kullanıcı', 'campsite',
   extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'traveler', 'Ayşe', '00000000-0000-4000-8000-00000000000a');
insert into public.place_photos (submission_id, storage_path, thumb_path, width, height, status, stayed_declared, added_with_place) values
  ('95000000-0000-4000-8000-000000000001', 'x/1.jpg', 'x/1_t.jpg', 800, 600, 'pending', false, true),
  ('95000000-0000-4000-8000-000000000002', 'x/2.jpg', 'x/2_t.jpg', 800, 600, 'pending', false, true);

insert into public.places (id, subcategory, category, name, location, origin) values
  ('96000000-0000-4000-8000-000000000001', 'campsite', 'camp', 'Onaylı', extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'staff');
insert into public.place_submissions (id, status, name, subcategory, location, source_kind, source_name, submitter_id, resulting_place_id) values
  ('95000000-0000-4000-8000-000000000003', 'approved', 'Onaylı toplu', 'campsite',
   extensions.st_setsrid(extensions.st_makepoint(30.7, 36.8), 4326)::extensions.geography, 'open_data', 'OSM', null, '96000000-0000-4000-8000-000000000001');
insert into public.place_photos (submission_id, place_id, storage_path, thumb_path, width, height, status, stayed_declared, added_with_place) values
  ('95000000-0000-4000-8000-000000000003', '96000000-0000-4000-8000-000000000001', 'x/3.jpg', 'x/3_t.jpg', 800, 600, 'approved', false, true);

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.admin_remove_submission_photos(array['95000000-0000-4000-8000-000000000001']::uuid[]) $$, '42501', null, 'non-admin refused');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is(public.admin_remove_submission_photos(array['95000000-0000-4000-8000-000000000001', '95000000-0000-4000-8000-000000000002']::uuid[]), 1, 'only the bulk suggestion photo is removed');
select is((select count(*)::int from public.place_photos where submission_id = '95000000-0000-4000-8000-000000000001'), 0, 'bulk photo gone');
select is((select count(*)::int from public.place_photos where submission_id = '95000000-0000-4000-8000-000000000002'), 1, 'user photo kept');
select is((select count(*)::int from public.place_submissions where id = '95000000-0000-4000-8000-000000000001'), 1, 'suggestion stays');
select is((select count(*)::int from public.moderation_logs where entity_id = '95000000-0000-4000-8000-000000000001' and action = 'remove_photos'), 1, 'logged');

-- approved bulk suggestion: its photo hangs on the new place and can be removed; the place stays
select is(public.admin_remove_submission_photos(array['95000000-0000-4000-8000-000000000003']::uuid[]), 1, 'approved bulk photo removed');
select is((select count(*)::int from public.place_photos where submission_id = '95000000-0000-4000-8000-000000000003'), 0, 'approved photo gone');
select is((select count(*)::int from public.places where id = '96000000-0000-4000-8000-000000000001'), 1, 'place stays');
select * from finish();
rollback;
