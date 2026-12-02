begin;
\ir helpers.psql
select plan(25);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
insert into public.profiles (id, username, display_name, travel_styles, visibility) values
  ('00000000-0000-4000-8000-0000000000ad', 'yetkili', 'Y', '{car}', 'public'),
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'private'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}', 'public');

-- Creating posts
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.create_post('   ') $$, '23514', null, 'empty post is refused');
select lives_ok($$ select public.create_post('Kaş''ta harika bir gün') $$, 'text post');
select lives_ok($$ select public.create_post('Uzun yazı …', 'Likya Yolu notlarım',
  '[{"storage_path":"00000000-0000-4000-8000-00000000000a/p1.jpg","thumb_path":"00000000-0000-4000-8000-00000000000a/p1_t.jpg","width":1600,"height":1200}]'::jsonb) $$,
  'blog post with a photo');
select throws_ok($$ select public.create_post('x', null,
  '[{"storage_path":"00000000-0000-4000-8000-00000000000b/x.jpg","thumb_path":"00000000-0000-4000-8000-00000000000b/x_t.jpg","width":10,"height":10}]'::jsonb) $$,
  '23514', null, 'photos must be in the author''s own folder');
select throws_ok($$ select public.create_post(repeat('a', 2001)) $$, '23514', null, 'short posts are limited to 2000 characters');
select throws_ok($$ insert into public.posts (author_id, body) values ('00000000-0000-4000-8000-00000000000a', 'x') $$, '42501', null, 'posts only through RPCs');

-- Reading follows profile privacy
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.create_post('Gizli hesabımdan selam');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 2, 'public profile posts are visible');
select is((select media -> 0 ->> 'width' from public.profile_posts('00000000-0000-4000-8000-00000000000a') where title is not null), '1600', 'post carries its photos');
select is((select count(*)::int from public.profile_posts('00000000-0000-4000-8000-00000000000b')), 0, 'private profile posts are hidden from non-followers');
select public.follow_user('00000000-0000-4000-8000-00000000000b');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.respond_follow('00000000-0000-4000-8000-00000000000c', true);
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profile_posts('00000000-0000-4000-8000-00000000000b')), 1, 'accepted follower sees private posts');

-- Comments
select lives_ok($$ select public.add_comment((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a') where title is null), 'Çok güzel!') $$, 'user comments');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select count(*)::int from public.notifications where type = 'new_comment'), 1, 'post owner is notified');
select is((select (is_mine, can_delete)::text from public.post_comment_list((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a') where title is null))), '(f,t)',
  'post owner may delete others'' comments');
select throws_ok($$ select public.edit_comment((select c.id from public.post_comment_list((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a') where title is null)) c), 'değişti') $$,
  'P0002', null, 'only the comment author edits it');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select lives_ok($$ select public.edit_comment((select c.id from public.post_comment_list((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a') where title is null)) c), 'Harika!') $$,
  'comment author edits');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.delete_comment((select c.id from public.post_comment_list((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a') where title is null)) c)) $$,
  'post owner deletes a comment');

-- Editing / deleting posts
select lives_ok($$ select public.edit_post((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a') where title is null), 'Kaş''ta harika bir gün (düzeltildi)') $$, 'author edits post');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select throws_ok($$ select public.delete_post((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a') where title is null)) $$, 'P0002', null, 'others cannot delete');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is(public.delete_post((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a') where title is not null)),
  array['00000000-0000-4000-8000-00000000000a/p1.jpg', '00000000-0000-4000-8000-00000000000a/p1_t.jpg'], 'deleting returns the files to remove');

-- Admin can hide; hidden posts disappear for others but stay for the author
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select lives_ok($$ select public.admin_set_post_status((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 'hidden') $$, 'admin hides a post');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 0, 'hidden post is not shown to others');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select status from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 'hidden', 'author still sees it (marked hidden)');

-- Blocking hides posts too (post published again first, so the block is what hides it)
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_set_post_status((select id from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 'published');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 1, 'post visible again before the block');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.block_user('00000000-0000-4000-8000-00000000000c');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.profile_posts('00000000-0000-4000-8000-00000000000a')), 0, 'blocked user sees no posts');

-- Visited places on profiles
select tests.as_anon();
select throws_ok($$ select * from public.profile_visited_places('00000000-0000-4000-8000-00000000000a') $$, '42501', null, 'guests cannot list visited places');

select * from finish();
rollback;
