begin;
\ir helpers.psql
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-0000000000ad', 'yetkili', 'Y', '{car}'),
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.create_post('x', null, '[]', '{"storage_path":"00000000-0000-4000-8000-00000000000a/v.mp4","width":720,"height":1280,"duration_ms":45000,"size_bytes":1000}') $$,
  '23514', null, 'videos longer than 30 s are refused');
select throws_ok($$ select public.create_post('x', null, '[]', '{"storage_path":"00000000-0000-4000-8000-00000000000a/v.mp4","width":720,"height":1280,"duration_ms":20000,"size_bytes":30000000}') $$,
  '23514', null, 'videos over 25 MB are refused');
select throws_ok($$ select public.create_post('x', null,
  '[{"storage_path":"00000000-0000-4000-8000-00000000000a/p.jpg","thumb_path":"00000000-0000-4000-8000-00000000000a/p_t.jpg","width":10,"height":10}]',
  '{"storage_path":"00000000-0000-4000-8000-00000000000a/v.mp4","width":720,"height":1280,"duration_ms":20000,"size_bytes":1000}') $$,
  '23514', null, 'photos and a video cannot be mixed');
select lives_ok($$ select public.create_post('Şelale', null, '[]', '{"storage_path":"00000000-0000-4000-8000-00000000000a/v.mp4","width":720,"height":1280,"duration_ms":20000,"size_bytes":5000000}') $$,
  'user posts a short video');
select is((select status from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 'pending', 'video post waits for review');
select is((select media -> 0 ->> 'kind' from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 'video', 'media kind is returned');

select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 0, 'others do not see a pending video post');
select throws_ok($$ select public.admin_review_video_post((select id from public.posts limit 1), true) $$, '42501', null, 'only admins review');

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select is((select count(*)::int from public.notifications where type = 'admin_new_video'), 1, 'admins are notified');
select is((select count(*)::int from public.admin_pending_video_posts()), 1, 'admin queue lists it');
select throws_ok($$ select public.admin_review_video_post((select id from public.admin_pending_video_posts()), false, '') $$, '23514', null, 'rejecting needs a reason');
select lives_ok($$ select public.admin_review_video_post((select id from public.admin_pending_video_posts()), true) $$, 'admin approves');

select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 1, 'approved video post is public');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select count(*)::int from public.notifications where type = 'video_approved'), 1, 'author is told it was approved');

select * from finish();
rollback;
