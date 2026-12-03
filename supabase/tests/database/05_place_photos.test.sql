begin;
\ir helpers.psql
select plan(16);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_create_place('Göl Kampı', 'campsite', 30.5, 37.5, 'site_visit', 'Ziyaret');

-- Upload rules
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.submit_place_photo((select id from public.places limit 1),
  '00000000-0000-4000-8000-00000000000a/1.jpg', '00000000-0000-4000-8000-00000000000a/1_t.jpg', 1600, 1200, false) $$,
  '23514', null, 'photo requires the "I stayed here" declaration');
select throws_ok($$ select public.submit_place_photo((select id from public.places limit 1),
  '00000000-0000-4000-8000-00000000000b/1.jpg', '00000000-0000-4000-8000-00000000000b/1_t.jpg', 1600, 1200, true) $$,
  '23514', null, 'photo files must be in the uploader folder');
select lives_ok($$ select public.submit_place_photo((select id from public.places limit 1),
  '00000000-0000-4000-8000-00000000000a/1.jpg', '00000000-0000-4000-8000-00000000000a/1_t.jpg', 1600, 1200, true, 'Gün batımı') $$,
  'a guest who stayed can add a photo');
select is((select status::text from public.place_photos), 'pending', 'new photos wait for review');
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('place-photos', '00000000-0000-4000-8000-00000000000a/1.jpg') $$,
  'user uploads into own folder');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('place-photos', '00000000-0000-4000-8000-00000000000b/x.jpg') $$,
  '42501', null, 'cannot upload into another folder');

-- Pending photo is private
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.place_photos), 0, 'others cannot see a pending photo');
select is((select count(*)::int from storage.objects where bucket_id = 'place-photos'), 0, 'others cannot read the pending file');
select throws_ok($$ select public.admin_review_photo((select id from public.place_photos limit 1), true) $$, '42501', null, 'non-admin cannot review');

-- Admin review
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select is((select count(*)::int from public.notifications where type = 'admin_new_photo'), 1, 'admins are notified of new photos');
select throws_ok($$ select public.admin_review_photo((select id from public.place_photos limit 1), false, '') $$, '23514', null, 'reject needs a reason');
select lives_ok($$ select public.admin_review_photo((select id from public.place_photos limit 1), true) $$, 'admin approves the photo');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select count(*)::int from public.place_photos where status = 'approved'), 1, 'approved photo is visible to signed-in users');
select tests.as_anon();
select is((select count(*)::int from storage.objects where bucket_id = 'place-photos'), 1, 'approved file is readable by guests');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select count(*)::int from public.notifications where type = 'photo_approved'), 1, 'uploader is notified of approval');

-- Archiving the place hides its photos
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_archive_place((select id from public.places limit 1));
select tests.as_superuser();
insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.place_photos where status = 'approved'), 0, 'photos of archived places are hidden');

select * from finish();
rollback;
