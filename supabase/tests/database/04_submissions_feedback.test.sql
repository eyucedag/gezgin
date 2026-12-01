begin;
\ir helpers.psql
select plan(28);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');

-- Submit
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.suggest_place('Göl kenarı kamp', 'wild_camping', 30.1, 37.1, jsonb_build_array(jsonb_build_object('storage_path', '00000000-0000-4000-8000-00000000000a/gol.jpg', 'thumb_path', '00000000-0000-4000-8000-00000000000a/gol_t.jpg', 'width', 1600, 'height', 1200))) $$, 'traveler can submit a place');
select is((select status::text from public.place_submissions where name = 'Göl kenarı kamp'), 'pending_review', 'submission waits for review');
select is((select count(*)::int from public.places_in_view(25, 35, 45, 43)), 0, 'pending submission is not on the map');
select throws_ok($$ select public.suggest_place('Çeşme', 'water', 30.2, 37.2, jsonb_build_array(jsonb_build_object('storage_path', '00000000-0000-4000-8000-00000000000a/cesme.jpg', 'thumb_path', '00000000-0000-4000-8000-00000000000a/cesme_t.jpg', 'width', 1600, 'height', 1200)), 'traveler', '', '{"potability":"potable"}'::jsonb) $$,
  '23514', null, 'traveler cannot claim potable water without an official link');
select throws_ok($$ select public.admin_review_submission((select id from public.place_submissions limit 1), 'approve') $$,
  '42501', null, 'traveler cannot approve');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.place_submissions), 0, 'users cannot see other users submissions');
select throws_ok($$ select public.resubmit_place((select id from public.place_submissions limit 1), 'x', 'campsite', 1, 1) $$,
  '42501', null, 'cannot edit someone else submission');

-- Admin side
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select is((select count(*)::int from public.notifications where type = 'admin_new_submission'), 1, 'admins are notified of new submissions');
select is((select count(*)::int from public.place_submissions), 1, 'admin sees the queue');
select lives_ok($$ select public.admin_claim_submission((select id from public.place_submissions where name = 'Göl kenarı kamp')) $$, 'admin claims submission');
select is((select status::text from public.place_submissions where name = 'Göl kenarı kamp'), 'in_review', 'claimed submission is in review');
select throws_ok($$ select public.admin_review_submission((select id from public.place_submissions where name = 'Göl kenarı kamp'), 'request_changes', '') $$,
  '23514', null, 'feedback is required to request changes');
select lives_ok($$ select public.admin_review_submission((select id from public.place_submissions where name = 'Göl kenarı kamp'), 'request_changes', 'Konumu biraz kuzeye al') $$,
  'admin requests changes');

-- Submitter fixes and resubmits
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select (data->>'feedback') from public.notifications where type = 'submission_changes_requested'), 'Konumu biraz kuzeye al',
  'submitter receives the feedback');
select lives_ok($$ select public.resubmit_place((select id from public.place_submissions limit 1), 'Göl kenarı kamp', 'wild_camping', 30.1, 37.11) $$,
  'submitter resubmits after changes');

-- Approve
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select isnt(public.admin_review_submission((select id from public.place_submissions limit 1), 'approve'), null, 'approval creates a place');
select is((select origin::text from public.places where name = 'Göl kenarı kamp'), 'traveler', 'approved place is a traveler discovery');
select is((select count(*)::int from public.moderation_logs where entity_type = 'place_submission'), 3, 'every step is audited');

select tests.as_anon();
select is((select count(*)::int from public.places_in_view(25, 35, 45, 43) where origin = 'traveler'), 1, 'approved place appears on the map');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select count(*)::int from public.notifications where type = 'submission_approved'), 1, 'submitter is notified of approval');
select lives_ok($$ select public.mark_notifications_read() $$, 'notifications can be marked read');
select is((select count(*)::int from public.notifications where read_at is null), 0, 'all own notifications read');
select is((select count(*)::int from public.find_duplicate_candidates(30.1001, 37.1101, 'campsite', 'kamp')), 1,
  'nearby place of the same category is flagged as a possible duplicate');

-- Feedback
select throws_ok($$ select public.submit_feedback('bug', 'kısa') $$, '23514', null, 'feedback needs a real description');
select lives_ok($$ select public.submit_feedback('bug', 'Harita açılmıyor, uygulama kapanıyor', '00000000-0000-4000-8000-00000000000a/s.jpg', '0.1.0', 'android', '15', 'Pixel') $$,
  'user can send feedback with a screenshot in their own folder');
select throws_ok($$ select public.submit_feedback('bug', 'Başkasının dosyası ekli', '00000000-0000-4000-8000-00000000000b/s.jpg') $$,
  '23514', null, 'screenshot must be in the reporter folder');

-- Rate limit: 10 submissions per 24 h (one already used above → 9 more pass, the next fails)
select tests.as_user('00000000-0000-4000-8000-00000000000b');
do $$ begin for i in 1..10 loop perform public.suggest_place('Deneme ' || i, 'viewpoint', 31, 38, jsonb_build_array(jsonb_build_object('storage_path', '00000000-0000-4000-8000-00000000000b/d' || i || '.jpg', 'thumb_path', '00000000-0000-4000-8000-00000000000b/d' || i || '_t.jpg', 'width', 10, 'height', 10))); end loop; end $$;
select throws_ok($$ select public.suggest_place('Fazla', 'viewpoint', 31, 38, jsonb_build_array(jsonb_build_object('storage_path', '00000000-0000-4000-8000-00000000000b/fazla.jpg', 'thumb_path', '00000000-0000-4000-8000-00000000000b/fazla_t.jpg', 'width', 1600, 'height', 1200))) $$, 'P0429', null, 'daily submission limit is enforced');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.admin_set_feedback_status((select id from public.feedback_reports limit 1), 'resolved') $$,
  '42501', null, 'non-admin cannot resolve feedback');

select * from finish();
rollback;
