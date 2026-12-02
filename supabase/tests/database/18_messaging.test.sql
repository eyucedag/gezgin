begin;
\ir helpers.psql
select plan(24);

-- a ↔ b mutual followers; c follows nobody; d has message requests turned off.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid'),
  ('00000000-0000-4000-8000-00000000000d', 'd@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles, visibility, messaging_policy) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public', 'everyone'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'public', 'everyone'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}', 'public', 'everyone'),
  ('00000000-0000-4000-8000-00000000000d', 'deniz', 'Deniz L.', '{walking}', 'public', 'nobody');
insert into public.follows (follower_id, followee_id, status) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b', 'accepted'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000a', 'accepted');

-- Mutual followers: direct
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is(public.message_permission('00000000-0000-4000-8000-00000000000b'), 'direct', 'mutual followers write directly');
select is(public.message_permission('00000000-0000-4000-8000-00000000000d'), 'none', 'requests turned off: cannot write');
select lives_ok($$ select public.send_message('10000000-0000-4000-8000-000000000001', 'Merhaba Bora', null, '00000000-0000-4000-8000-00000000000b') $$,
  'first message creates the conversation');
select is((select status from public.conversations), 'active', 'conversation between mutual followers is active');
select lives_ok($$ select public.send_message('10000000-0000-4000-8000-000000000001', 'Merhaba Bora', null, '00000000-0000-4000-8000-00000000000b') $$,
  'a retried send with the same id is accepted');
select is((select count(*)::int from public.messages), 1, 'and stored once');
select is((select other_read_at from public.conversation_detail((select id from public.conversations))), null, 'not seen yet');
select throws_ok($$ select public.send_message('10000000-0000-4000-8000-000000000002', '   ', null, '00000000-0000-4000-8000-00000000000b') $$,
  '23514', null, 'empty message rejected');
select throws_ok($$ insert into public.messages (id, conversation_id, sender_id, body) select gen_random_uuid(), id, '00000000-0000-4000-8000-00000000000a', 'x' from public.conversations $$,
  '42501', null, 'no direct inserts');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select unread from public.my_conversations()), 1, 'recipient has 1 unread');
select is(public.unread_message_count(), 1, 'tab badge counts it');
select public.mark_conversation_read((select id from public.conversations));
select is(public.unread_message_count(), 0, 'reading clears the badge');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select isnt((select other_read_at from public.conversation_detail((select id from public.conversations))), null, 'sender sees "Görüldü"');
update public.profiles set show_read_receipts = false where id = '00000000-0000-4000-8000-00000000000a';
select is((select other_read_at from public.conversation_detail((select id from public.conversations))), null, 'turning receipts off hides them for me too');

-- Strangers: request
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.messages), 0, 'others cannot read the chat');
select is(public.message_permission('00000000-0000-4000-8000-00000000000a'), 'request', 'a stranger can send a request');
select public.send_message('20000000-0000-4000-8000-000000000001', 'Selam, rotan hakkında soru', null, '00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.send_message('20000000-0000-4000-8000-000000000002', 'Cevap ver lütfen', null, '00000000-0000-4000-8000-00000000000a') $$,
  'P0409', null, 'only one message until the request is answered');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select is_request from public.my_conversations() where other_username = 'cem'), true, 'recipient sees it as a request');
select is((select count(*)::int from public.notifications where type = 'message_request'), 1, 'and gets a notification');
select public.respond_message_request((select conversation_with('00000000-0000-4000-8000-00000000000c')), false);
select is((select count(*)::int from public.my_conversations() where other_username = 'cem'), 0, 'a declined request disappears for the recipient');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select waiting from public.my_conversations() where other_username = 'ayse'), true, 'the sender still sees "waiting" (decline not revealed)');

-- Delete and block
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select throws_ok($$ select public.delete_message('10000000-0000-4000-8000-000000000001') $$, 'P0002', null, 'cannot delete someone else''s message');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.delete_message('10000000-0000-4000-8000-000000000001');
select is((select body from public.messages where id = '10000000-0000-4000-8000-000000000001'), '', 'deleted message text is removed');
select public.block_user('00000000-0000-4000-8000-00000000000b');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select throws_ok($$ select public.send_message('10000000-0000-4000-8000-000000000003', 'Hey', (select conversation_with('00000000-0000-4000-8000-00000000000a'))) $$,
  '42501', null, 'blocked: cannot write');

select * from finish();
rollback;
