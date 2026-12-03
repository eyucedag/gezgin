begin;
\ir helpers.psql
select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora', '{car}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem', '{car}');
insert into public.follows (follower_id, followee_id) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000a');

-- 1. Hashtags: same cases as packages/shared/src/hashtags.test.ts
select is(private.hashtags_of('Bugün #Kaçkar ve #IĞDIR yolundayız #İzmir'), array['kaçkar', 'ığdır', 'izmir'], 'Turkish tags, tr-TR lower case');
select is(private.hashtags_of('a#b test#tag https://x.com/#frag &#39; #1234 #_ #a'), '{}'::text[], 'glued, URL, entity, digits-only, short');
select is(private.hashtags_of('#kamp #KAMP'), array['kamp'], 'deduped');
select is(cardinality(private.hashtags_of((select string_agg('#etiket' || i, ' ') from generate_series(1, 12) i))), 10, 'at most 10');
select is(private.hashtags_of('#' || repeat('a', 41)), '{}'::text[], 'longer than 40 is not a tag');
select is(private.hashtags_of('Yol #Likya, güzel'), array['likya'], 'punctuation ends a tag');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
create temp table p1 on commit drop as select public.create_post('İlk gün #Likya #kamp') as id;
select tests.as_superuser();
grant select on p1 to authenticated;
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.tag_posts('Likya')), 1, 'tag list finds the post (any case)');
select is((select count(*)::int from public.tag_posts('#kamp')), 1, 'leading # is ignored');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.edit_post((select id from p1), 'İkinci gün #Kaş');
select is((select count(*)::int from public.tag_posts('likya')), 0, 'edit removes the old tag');
select is((select count(*)::int from public.tag_posts('kaş')), 1, 'edit adds the new tag');
select tests.as_superuser();
update public.profiles set visibility = 'private' where id = '00000000-0000-4000-8000-00000000000a';
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.tag_posts('kaş')), 0, 'private author: not shown to a non-follower');
select tests.as_anon();
select throws_ok($$ select * from public.tag_posts('kaş') $$, '42501', null, 'guests cannot list');
select tests.as_superuser();
update public.profiles set visibility = 'public' where id = '00000000-0000-4000-8000-00000000000a';

-- 2. Route messages
insert into public.routes (id, owner_id, title, notes) values
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Likya Yolu', 'gizli not');
insert into public.route_stops (route_id, position, name, lng, lat, note) values
  ('70000000-0000-4000-8000-000000000001', 1, 'Kaş', 29.6, 36.2, 'durak notu'),
  ('70000000-0000-4000-8000-000000000001', 0, 'Fethiye', 29.1, 36.6, '');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.send_route_message('80000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', null, '00000000-0000-4000-8000-00000000000b') $$, 'owner sends a route');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select route_snapshot -> 'stops' -> 0 ->> 'name' from public.messages where id = '80000000-0000-4000-8000-000000000001'), 'Fethiye', 'recipient reads the copy, stops in order');
select is((select route_snapshot::text like '%not%' from public.messages where id = '80000000-0000-4000-8000-000000000001'), false, 'notes are not copied');
select is((select count(*)::int from public.routes), 0, 'recipient still cannot read the route itself');
select throws_ok($$ select public.send_route_message('80000000-0000-4000-8000-000000000002', '70000000-0000-4000-8000-000000000001', null, '00000000-0000-4000-8000-00000000000a') $$, 'P0002', null, 'someone else cannot send my route');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.delete_message('80000000-0000-4000-8000-000000000001');
select tests.as_superuser();
select is((select route_snapshot is null and route_id is null from public.messages where id = '80000000-0000-4000-8000-000000000001'), true, 'deleting the message drops the copy');

-- 3. Archive
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.send_message('80000000-0000-4000-8000-000000000003', 'selam', null, '00000000-0000-4000-8000-00000000000a');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.archive_conversation((select id from public.my_conversations()), true);
select is((select archived from public.my_conversations()), true, 'archived');
select is((select archived from public.conversation_detail((select id from public.my_conversations()))), true, 'detail says archived');
-- A newer message brings it back (archive time moved back: the test runs in one transaction, so now() is fixed).
select tests.as_superuser();
update public.conversation_members set archived_at = now() - interval '1 minute' where user_id = '00000000-0000-4000-8000-00000000000a';
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select archived from public.my_conversations()), false, 'the other side is not affected');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select archived from public.my_conversations()), false, 'a newer message unarchives');

select * from finish();
rollback;
