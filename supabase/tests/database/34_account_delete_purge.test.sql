begin;
\ir helpers.psql
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora', '{car}'),
  ('00000000-0000-4000-8000-0000000000ad', 'denetci', 'Denetçi', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
insert into public.follows (follower_id, followee_id) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000a');

-- Ayşe uses the app: follows Bora (notification to Bora), messages him, suggests a place, reports, sends feedback.
select tests.as_user('00000000-0000-4000-8000-00000000000b');
create temp table c on commit drop as select public.send_message(gen_random_uuid(), 'Selam Ayşe', null, '00000000-0000-4000-8000-00000000000a') as id;
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.send_message(gen_random_uuid(), 'Selam Bora', (select id from c));
select public.suggest_place('Göl kenarı kamp', 'wild_camping', 30.1, 37.1, jsonb_build_array(jsonb_build_object('storage_path', '00000000-0000-4000-8000-00000000000a/gol.jpg', 'thumb_path', '00000000-0000-4000-8000-00000000000a/gol_t.jpg', 'width', 1600, 'height', 1200)));
select public.submit_feedback('bug', 'Harita açılmıyor');
select public.admin_create_place('Kamp', 'campsite', 30.5, 36.5, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'public') from (select tests.as_user('00000000-0000-4000-8000-0000000000ad')) x;
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.report_place((select id from public.places where name = 'Kamp'), 'wrong_location', 'yanlış');
select public.report_content('message', (select id from public.messages where body = 'Selam Ayşe'), 'spam', 'deneme');
select tests.as_superuser();
-- A notification to Bora naming Ayşe; a published place she created.
insert into public.notifications (user_id, type, data) values ('00000000-0000-4000-8000-00000000000b', 'new_follower', '{"username":"ayse"}');
update public.places set created_by = '00000000-0000-4000-8000-00000000000a' where name = 'Kamp';

select ok((select count(*) from public.notifications where type in ('admin_new_submission', 'admin_new_feedback', 'admin_new_place_report')) >= 3, 'admins were notified');

delete from auth.users where id = '00000000-0000-4000-8000-00000000000a';

select is((select count(*)::int from public.messages where body = 'Selam Bora'), 0, 'her messages are gone from the other person''s chat');
select is((select count(*)::int from public.conversations where id = (select id from c)), 0, 'the conversation is gone for both (it had only the two of them)');
select is((select count(*)::int from public.place_submissions where name = 'Göl kenarı kamp'), 0, 'her place suggestion is gone');
select is((select count(*)::int from public.place_photos where storage_path like '00000000-0000-4000-8000-00000000000a/%'), 0, 'its photo rows are gone');
select is((select count(*)::int from public.feedback_reports where description = 'Harita açılmıyor'), 0, 'her feedback is gone');
select is((select count(*)::int from public.place_reports where details = 'yanlış'), 0, 'her place report is gone');
select is((select count(*)::int from public.content_reports where details = 'deneme'), 0, 'her content report is gone');
select is((select count(*)::int from public.notifications where data ->> 'username' = 'ayse'), 0, 'notifications naming her are gone');
select is((select count(*)::int from public.notifications where type in ('admin_new_submission', 'admin_new_feedback', 'admin_new_place_report')), 0, 'admin notifications about her items are gone');
select is((select created_by from public.places where name = 'Kamp'), null, 'an approved place stays on the map without her name');

select * from finish();
rollback;
