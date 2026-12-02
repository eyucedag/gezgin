begin;
\ir helpers.psql
select plan(27);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles, city, birth_date, visibility) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'Fethiye', date '1990-05-01', 'public'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'Kaş', date '1985-01-01', 'private'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}', null, null, 'public');

-- Reserved usernames (new accounts only)
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select ok(not public.is_username_available('adm1n_ali'), 'leet-speak admin is reserved');
select ok(not public.is_username_available('yonetici.ece'), 'Turkish "yönetici" is reserved');
select ok(not public.is_username_available('gezgin_resmi'), 'official-looking names are reserved');
select ok(public.is_username_available('gezgin_ali'), 'ordinary names with "gezgin" are allowed');
select tests.as_superuser();
insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000000d', 'd@test.invalid');
select tests.as_user('00000000-0000-4000-8000-00000000000d');
select throws_ok($$ insert into public.profiles (id, username, display_name, travel_styles) values ('00000000-0000-4000-8000-00000000000d', 'admin_01x', 'X', '{car}') $$,
  '23514', null, 'reserved username rejected on insert');
select throws_ok($$ insert into public.profiles (id, username, display_name, travel_styles, birth_date) values ('00000000-0000-4000-8000-00000000000d', 'genc', 'X', '{car}', current_date - interval '17 years') $$,
  '23514', null, 'users must be 18+');

-- Raw rows are private; profile_view applies the rules
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profiles), 1, 'raw profile rows: only your own');
select is((select (city, age, can_see)::text from public.profile_view('ayse')), '(Fethiye,' || extract(year from age(current_date, date '1990-05-01'))::int || ',t)', 'public profile shows city and age');
select is((select (is_private, can_see, city, age)::text from public.profile_view('bora')), '(t,f,,)', 'private profile hides details from non-followers');
select tests.as_anon();
select throws_ok($$ select * from public.profile_view('ayse') $$, '42501', null, 'guests cannot view profiles');

-- Following
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is(public.follow_user('00000000-0000-4000-8000-00000000000a'), 'accepted', 'following a public profile is immediate');
select is(public.follow_user('00000000-0000-4000-8000-00000000000b'), 'pending', 'following a private profile sends a request');
select throws_ok($$ insert into public.follows (follower_id, followee_id) values ('00000000-0000-4000-8000-00000000000c', '00000000-0000-4000-8000-00000000000a') $$,
  '42501', null, 'follows only through RPCs');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select array_agg(username) from public.my_follow_requests()), array['cem'], 'owner sees the request');
select is((select count(*)::int from public.notifications where type = 'follow_request'), 1, 'owner is notified of the request');
select lives_ok($$ select public.respond_follow('00000000-0000-4000-8000-00000000000c', true) $$, 'owner accepts');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select (can_see, city)::text from public.profile_view('bora')), '(t,Kaş)', 'accepted follower sees private details');
select is((select count(*)::int from public.notifications where type = 'follow_accepted'), 1, 'follower is told the request was accepted');

-- Lists and mutual friends: Ayşe follows Bora too → for Cem looking at Ayşe, Bora is a mutual
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.follow_user('00000000-0000-4000-8000-00000000000b');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.respond_follow('00000000-0000-4000-8000-00000000000a', true);
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select array_agg(username) from public.profile_people('00000000-0000-4000-8000-00000000000a', 'mutual')), array['bora'], 'mutual friends');
select is((select array_agg(username order by username) from public.profile_people('00000000-0000-4000-8000-00000000000b', 'followers')), array['ayse', 'cem'], 'followers list');
select is((select follower_count from public.profile_view('bora')), 2, 'follower count');

-- Blocking
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select lives_ok($$ select public.block_user('00000000-0000-4000-8000-00000000000c') $$, 'user blocks someone');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profile_view('bora')), 0, 'blocked user cannot see the profile');
select is((select count(*)::int from public.search_people('bor')), 0, 'blocked user does not find them in search');
select throws_ok($$ select public.follow_user('00000000-0000-4000-8000-00000000000b') $$, 'P0002', null, 'blocked user cannot follow');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select array_agg(username) from public.my_blocked_people()), array['cem'], 'blocked list');
select is((select count(*)::int from public.follows where follower_id = '00000000-0000-4000-8000-00000000000c'), 0, 'blocking removed the follow');

select * from finish();
rollback;
