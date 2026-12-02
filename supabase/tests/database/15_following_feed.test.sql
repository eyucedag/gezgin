begin;
\ir helpers.psql
select plan(5);
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles, visibility) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'private'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{bicycle}', 'public');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.create_post('Ayşe paylaştı');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.create_post('Bora (gizli) paylaştı');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.following_feed()), 0, 'empty when following nobody and nothing posted');
select public.create_post('Cem''in kendi paylaşımı');
select is((select array_agg(author_username order by author_username) from public.following_feed()), array['cem'], 'my own posts are in the feed');
select public.follow_user('00000000-0000-4000-8000-00000000000a');
select public.follow_user('00000000-0000-4000-8000-00000000000b');
select is((select array_agg(author_username order by author_username) from public.following_feed()), array['ayse', 'cem'], 'posts of followed people; a pending request to a private profile shows nothing');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.respond_follow('00000000-0000-4000-8000-00000000000c', true);
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.following_feed()), 3, 'accepted follow of a private profile shows its posts');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.block_user('00000000-0000-4000-8000-00000000000c');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select array_agg(author_username order by author_username) from public.following_feed()), array['bora', 'cem'], 'blocking removes the author from the feed');
select * from finish();
rollback;
