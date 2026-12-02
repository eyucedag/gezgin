begin;
\ir helpers.psql
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}');
-- Ayşe and Bora follow each other; Cem only follows Ayşe.
select tests.as_superuser();
insert into public.follows (follower_id, followee_id, status) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b', 'accepted'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000a', 'accepted'),
  ('00000000-0000-4000-8000-00000000000c', '00000000-0000-4000-8000-00000000000a', 'accepted');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select array_agg(username) from public.my_mutual_followers()), array['bora'], 'only mutual followers can be chosen');
select is(public.update_my_location(29.123456, 36.554321, 5), false, 'nothing is stored while not sharing');
select throws_ok($$ select public.start_location_share(array['00000000-0000-4000-8000-00000000000c']::uuid[], 60, 'exact') $$,
  '42501', null, 'cannot share with someone who is not a mutual follower');
select throws_ok($$ select public.start_location_share(array['00000000-0000-4000-8000-00000000000b']::uuid[], 45, 'exact') $$,
  '23514', null, 'only the offered durations');
select is(public.start_location_share(array['00000000-0000-4000-8000-00000000000b']::uuid[], 60, 'approximate'), 1, 'share with Bora for an hour');
select is(public.update_my_location(29.123456, 36.554321, 5), true, 'position stored while sharing');
select throws_ok($$ select * from public.last_locations $$, '42501', null, 'positions are not readable directly');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select (username, lng, lat)::text from public.shared_with_me()), '(ayse,29.12,36.55)', 'viewer gets the approximate (snapped) position');
select is((select count(*)::int from public.notifications where type = 'location_shared'), 1, 'viewer is notified');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.shared_with_me()), 0, 'others see nothing');

-- Unfollow ends sharing; stopping deletes the last position
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.start_location_share(array['00000000-0000-4000-8000-00000000000b']::uuid[], 30, 'exact');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select lng from public.shared_with_me()), 29.123456::double precision, 'exact share gives the exact position');
select public.unfollow_user('00000000-0000-4000-8000-00000000000a');
select is((select count(*)::int from public.shared_with_me()), 0, 'unfollowing ends the share');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.stop_location_share() $$, 'stop all');
select tests.as_superuser();
select is((select count(*)::int from public.last_locations), 0, 'last position deleted when nothing is shared');

select * from finish();
rollback;
