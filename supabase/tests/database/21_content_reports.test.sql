begin;
\ir helpers.psql
select plan(17);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
insert into public.profiles (id, username, display_name, travel_styles, visibility) values
  ('00000000-0000-4000-8000-0000000000ad', 'deniz_test', 'Admin A.', '{tent}', 'public'),
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'public'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}', 'public');
insert into public.follows (follower_id, followee_id, status) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b', 'accepted'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000a', 'accepted');

-- Bora posts, comments and messages Ayşe.
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.create_post('Rahatsız edici paylaşım');
select public.send_message('50000000-0000-4000-8000-000000000001', 'Kaba bir mesaj', null, '00000000-0000-4000-8000-00000000000a');
select public.send_message('50000000-0000-4000-8000-000000000002', 'Başka özel bir mesaj', (select public.conversation_with('00000000-0000-4000-8000-00000000000a')));

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.report_content('message', '50000000-0000-4000-8000-000000000001', 'harassment') $$, 'report a message I received');
select throws_ok($$ select public.report_content('message', '50000000-0000-4000-8000-000000000001', 'other', 'kısa') $$, '23514', null, '"other" needs a short explanation');
select throws_ok($$ select public.report_content('user', '00000000-0000-4000-8000-00000000000a', 'spam') $$, '23514', null, 'cannot report myself');
select lives_ok($$ select public.report_content('post', (select id from public.profile_posts('00000000-0000-4000-8000-00000000000b', null, 1)), 'inappropriate', null) $$, 'report a post');
select lives_ok($$ select public.report_content('user', '00000000-0000-4000-8000-00000000000b', 'spam') $$, 'report a person');
select throws_ok($$ select count(*) from public.content_reports $$, '42501', null, 'reports are not readable directly');
select throws_ok($$ select * from public.admin_content_reports() $$, '42501', null, 'only admins list reports');

-- Cem is not in the chat: cannot report (or see) its messages.
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select throws_ok($$ select public.report_content('message', '50000000-0000-4000-8000-000000000002', 'spam') $$, 'P0002', null, 'outsiders cannot report a chat message');

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select is((select count(*)::int from public.admin_content_reports()), 3, 'admin sees open reports');
select is((select snapshot ->> 'body' from public.admin_content_reports() where target_kind = 'message'), 'Kaba bir mesaj', 'admin sees only the reported message');
select is((select count(*)::int from public.notifications where type = 'admin_new_content_report' and user_id = '00000000-0000-4000-8000-0000000000ad'), 3, 'admins are notified');

-- Hide the message, restrict the person for 7 days.
select public.admin_resolve_report((select id from public.admin_content_reports() where target_kind = 'message'), 'hide');
select tests.as_superuser();
select is((select body from public.messages where id = '50000000-0000-4000-8000-000000000001'), '', 'hidden message text removed');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_resolve_report((select id from public.admin_content_reports() where target_kind = 'user'), 'restrict', 7, 'Lütfen kurallara uy');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select isnt((select restricted_until from public.my_account_status()), null, 'the person sees the restriction');
select throws_ok($$ select public.create_post('Yine paylaşım') $$, 'P0403', null, 'restricted: cannot post');
select throws_ok($$ select public.send_message('50000000-0000-4000-8000-000000000003', 'Hey', (select public.conversation_with('00000000-0000-4000-8000-00000000000a'))) $$,
  'P0403', null, 'restricted: cannot message');
select is((select count(*)::int from public.notifications where type = 'account_restricted'), 1, 'and is notified');

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_reinstate_user('00000000-0000-4000-8000-00000000000b');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select lives_ok($$ select public.create_post('Artık serbest') $$, 'reinstated: can post again');

select * from finish();
rollback;
