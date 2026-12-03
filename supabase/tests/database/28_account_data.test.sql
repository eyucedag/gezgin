begin;
\ir helpers.psql
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles, visibility) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'public');
insert into public.follows (follower_id, followee_id, status) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b', 'accepted');
insert into storage.objects (bucket_id, name, created_at) values
  ('message-photos', '00000000-0000-4000-8000-00000000000a/old.jpg', now() - interval '2 days'),
  ('message-photos', '00000000-0000-4000-8000-00000000000a/new.jpg', now()),
  ('avatars', '00000000-0000-4000-8000-00000000000a/old.jpg', now() - interval '2 days');

-- Export
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((public.export_my_data() -> 'profile' ->> 'username'), 'ayse', 'export holds my profile');
select is(jsonb_array_length(public.export_my_data() -> 'follows'), 1, 'export holds my follows');
select is((public.export_my_data() ->> 'email'), 'a@test.invalid', 'export holds my email');
select is((public.export_my_data() -> 'profile' ->> 'id'), '00000000-0000-4000-8000-00000000000a', 'only my own data');
select tests.as_anon();
select throws_ok($$ select public.export_my_data() $$, '42501', null, 'anon cannot export');

-- Cleanup helpers are server-only
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.orphan_message_photos(10) $$, '42501', null, 'users cannot list orphans');
select throws_ok($$ select public.check_cleanup_secret('x') $$, '42501', null, 'users cannot test the secret');
select tests.as_superuser();
select is(array(select public.orphan_message_photos(10)), array['00000000-0000-4000-8000-00000000000a/old.jpg'], 'only old unattached message photos');
select is(public.check_cleanup_secret(repeat('a', 64)), false, 'no vault: secret never matches');

select * from finish();
rollback;
