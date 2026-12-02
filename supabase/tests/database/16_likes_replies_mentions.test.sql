begin;
\ir helpers.psql
select plan(17);
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles, visibility) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'public'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}', 'private');

-- Mentions in a post
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.create_post('Kaş''ta @bora ve @CEM ile, @yok_boyle_biri yok');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.notifications where type = 'mentioned'), 1, 'mentioned user is notified (case-insensitive)');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.notifications where type = 'mentioned'), 1, 'a private user can see a public post, so they are notified too');

-- Likes
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is(public.toggle_post_like((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a'))), true, 'like');
select is((select (like_count, liked_by_me)::text from public.profile_posts('00000000-0000-4000-8000-00000000000a')), '(1,t)', 'like count and own like');
select is(public.toggle_post_like((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a'))), false, 'second tap removes the like');
select throws_ok($$ insert into public.post_likes (post_id, user_id) select id, '00000000-0000-4000-8000-00000000000b' from public.posts $$, '42501', null, 'likes only through RPCs');

-- Comments, replies, comment likes
select public.add_comment((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 'Harika!');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.add_comment((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 'Teşekkürler @bora',
  (select id from public.post_comment_list((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a'))) where parent_id is null)) $$,
  'post owner replies to a comment');
select is((select count(*)::int from public.post_comment_list((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a'))) where parent_id is not null), 1,
  'reply is linked to its comment');
select throws_ok($$ select public.add_comment((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 'iç içe',
  (select id from public.post_comment_list((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a'))) where parent_id is not null)) $$,
  'P0002', null, 'replies are one level deep');
select is(public.toggle_comment_like((select id from public.post_comment_list((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a'))) where parent_id is null)), true,
  'like a comment');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.notifications where type = 'comment_reply'), 1, 'the comment author is told about the reply');
select is((select count(*)::int from public.notifications where type = 'mentioned'), 2, 'mention in a reply notifies');
select is((select like_count from public.post_comment_list((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a'))) where parent_id is null), 1, 'comment like count');

-- Username change
select lives_ok($$ select public.change_username('bora_gezgin') $$, 'change username');
select is((select username from public.profiles where id = '00000000-0000-4000-8000-00000000000b'), 'bora_gezgin', 'username changed');
select throws_ok($$ select public.change_username('bora2') $$, 'P0410', null, 'only once every 10 days');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.change_username('adm1n_ayse') $$, '23505', null, 'reserved names are refused');

select * from finish();
rollback;
