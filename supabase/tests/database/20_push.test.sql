begin;
\ir helpers.psql
select plan(10);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles, visibility) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'public'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}', 'public');
insert into public.follows (follower_id, followee_id, status) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b', 'accepted'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000a', 'accepted');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is(public.my_push_status(), false, 'no phone registered yet');
select lives_ok($$ select public.register_push_token('ExponentPushToken[bora-iphone-0001]', 'ios') $$, 'register a phone');
select is(public.my_push_status(), true, 'now registered');
select throws_ok($$ select count(*) from public.push_tokens $$, '42501', null, 'tokens are not readable');
select throws_ok($$ select count(*) from public.push_outbox $$, '42501', null, 'outbox is not readable');

-- A message to Bora (has a phone) is queued; Ayşe (no phone) gets nothing queued.
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.send_message('40000000-0000-4000-8000-000000000001', 'Merhaba', null, '00000000-0000-4000-8000-00000000000b');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.send_message('40000000-0000-4000-8000-000000000002', 'Selam', (select public.conversation_with('00000000-0000-4000-8000-00000000000a')));
select tests.as_superuser();
select is((select array_agg(kind || ':' || (data ->> 'message_id')) from public.push_outbox where user_id = '00000000-0000-4000-8000-00000000000b'),
  array['message:40000000-0000-4000-8000-000000000001'], 'message queued for the recipient with a phone');
select is((select count(*)::int from public.push_outbox where user_id = '00000000-0000-4000-8000-00000000000a'), 0, 'nothing queued without a phone');

-- A message request is pushed once (as the request notification), not twice.
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select public.send_message('40000000-0000-4000-8000-000000000003', 'Tanışalım', null, '00000000-0000-4000-8000-00000000000b');
select tests.as_superuser();
select is((select array_agg(kind order by id) from public.push_outbox where user_id = '00000000-0000-4000-8000-00000000000b'),
  array['message', 'message_request'], 'a request is queued only as the request notification');

-- The same phone signing in with another account moves to that account.
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select public.register_push_token('ExponentPushToken[bora-iphone-0001]', 'ios');
select tests.as_superuser();
select is((select user_id from public.push_tokens where token = 'ExponentPushToken[bora-iphone-0001]'), '00000000-0000-4000-8000-00000000000c'::uuid,
  'a token belongs to one account at a time');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.unregister_push_token('ExponentPushToken[bora-iphone-0001]');
select tests.as_superuser();
select is((select count(*)::int from public.push_tokens), 1, 'cannot unregister someone else''s token');

select * from finish();
rollback;
