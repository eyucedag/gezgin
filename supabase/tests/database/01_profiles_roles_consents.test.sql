begin;
\ir helpers.psql
select plan(30);

-- Fixtures (superuser). Fixed UUIDs, clearly test-only.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid',
   '{"consents":{"terms":true,"privacy_notice":true,"cross_border_transfer":true,"marketing":false,"bogus":true},"consents_version":"v-test"}'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid', '{}'),
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid', '{}');

-- 1-2: consents come from sign-up metadata, only valid + true keys
select is((select count(*)::int from public.consents where user_id = '00000000-0000-4000-8000-00000000000a'), 3,
  'sign-up creates one consent row per granted, valid consent');
select is((select max(version) from public.consents where user_id = '00000000-0000-4000-8000-00000000000a'), 'v-test',
  'consent rows carry the document version');

-- 3-5: profile creation
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ insert into public.profiles (id, username, display_name, travel_styles)
  values ('00000000-0000-4000-8000-00000000000a', 'gezgin_a', 'Ayşe', '{tent,bicycle}') $$,
  'user can create own profile');
select throws_ok($$ insert into public.profiles (id, username, display_name, travel_styles)
  values ('00000000-0000-4000-8000-00000000000b', 'sahte_b', 'Sahte', '{car}') $$,
  '42501', null, 'user cannot create a profile for someone else');
select is((select array_agg(role::text) from public.user_roles), array['traveler'],
  'new profile gets the traveler role (and user sees only own roles)');

-- 6-9: column-level protection + own update
select throws_ok($$ update public.profiles set trust_score = 100 $$, '42501', null, 'trust_score is not client-writable');
select throws_ok($$ update public.profiles set is_verified = true $$, '42501', null, 'is_verified is not client-writable');
select throws_ok($$ update public.profiles set username = 'baskasi' $$, '42501', null, 'username cannot be changed by client');
select lives_ok($$ update public.profiles set bio = 'Çadırla Anadolu' $$, 'owner can update editable fields');
select public.set_my_name('Ayşe', 'yılmaz');

-- 10-12: role escalation attempts
select throws_ok($$ insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-00000000000a', 'admin') $$,
  '42501', null, 'user cannot insert roles directly');
select throws_ok($$ select public.assign_role('00000000-0000-4000-8000-00000000000a', 'admin') $$,
  '42501', null, 'non-admin cannot call assign_role');
select is((select count(*)::int from public.moderation_logs), 0, 'regular user cannot read moderation logs');

-- 13-15: other user B
select tests.as_user('00000000-0000-4000-8000-00000000000b');
update public.profiles set bio = 'hack' where id = '00000000-0000-4000-8000-00000000000a';
select tests.as_superuser();
select is((select display_name from public.profiles where id = '00000000-0000-4000-8000-00000000000a'), 'Ayşe Y.',
  'user cannot update another profile');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.consents), 0, 'user cannot read other users consents');
select throws_ok($$ insert into public.profiles (id, username, display_name, travel_styles)
  values ('00000000-0000-4000-8000-00000000000b', 'admin', 'B', '{car}') $$, '23514', null, 'reserved username rejected');

-- 16-19: input constraints
select throws_ok($$ insert into public.profiles (id, username, display_name, travel_styles)
  values ('00000000-0000-4000-8000-00000000000b', 'Buyuk', 'B', '{car}') $$, '23514', null, 'uppercase username rejected');
select throws_ok($$ insert into public.profiles (id, username, display_name, travel_styles)
  values ('00000000-0000-4000-8000-00000000000b', 'b_user', 'B', '{}') $$, '23514', null, 'at least one travel style required');
select throws_ok($$ insert into public.profiles (id, username, display_name, travel_styles, languages)
  values ('00000000-0000-4000-8000-00000000000b', 'b_user', 'B', '{car}', '{xx}') $$, '23514', null, 'unknown language rejected');
select throws_ok($$ insert into public.profiles (id, username, display_name, travel_styles, avatar_path)
  values ('00000000-0000-4000-8000-00000000000b', 'b_user', 'B', '{car}', '00000000-0000-4000-8000-00000000000a/x.jpg') $$,
  '23514', null, 'avatar path must be inside own folder');

-- 20-22: username availability RPC
select is(public.is_username_available('GEZGIN_A'), false, 'taken username (case-insensitive) unavailable');
select is(public.is_username_available('yeni_gezgin'), true, 'free username available');
select is(public.is_username_available('destek'), false, 'reserved username unavailable');

-- 23-25: raw profile rows are private (others read profiles via profile_view, see 09)
select tests.as_anon();
select throws_ok($$ select count(*) from public.profiles $$, '42501', null, 'guests cannot read profile rows');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
update public.profiles set visibility = 'private';
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.profiles where id = '00000000-0000-4000-8000-00000000000a'), 0, 'other users cannot read someone else''s row');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select count(*)::int from public.profiles), 1, 'owner still sees own private profile');

-- 26-28: admin path + append-only audit
select tests.as_superuser();
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select lives_ok($$ select public.assign_role('00000000-0000-4000-8000-00000000000a', 'moderator') $$, 'admin can assign roles');
select is((select count(*)::int from public.moderation_logs where action = 'assign_role'), 1, 'role change is audited');
select tests.as_superuser();
select throws_ok($$ delete from public.moderation_logs $$, '42501', null, 'audit log is append-only even for superuser');

-- 29-30: avatar storage policies
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-4000-8000-00000000000a/avatar.jpg') $$,
  'user can upload into own avatar folder');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-4000-8000-00000000000b/avatar.jpg') $$,
  '42501', null, 'user cannot upload into another users folder');

select * from finish();
rollback;
