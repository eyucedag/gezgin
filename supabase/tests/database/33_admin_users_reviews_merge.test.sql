begin;
\ir helpers.psql
select plan(23);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse_k', 'Ayşe Kaya', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora', '{car}'),
  ('00000000-0000-4000-8000-0000000000ad', 'denetci', 'Denetçi', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');

-- Users
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select * from public.admin_find_users('') $$, '42501', null, 'users: admins only');
select throws_ok($$ select * from public.admin_find_places('') $$, '42501', null, 'places: admins only');
select throws_ok($$ select * from public.admin_reviews() $$, '42501', null, 'reviews: admins only');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select is((select username from public.admin_find_users('@AYSE')), 'ayse_k', 'finds by username (any case, leading @)');
select is((select count(*)::int from public.admin_find_users('kaya')), 1, 'finds by display name');
select is((select count(*)::int from public.admin_find_users('_')), 1, '"_" is not a wildcard');
select is((select roles from public.admin_find_users('denetci')), array['traveler', 'admin'], 'shows roles');
select public.assign_role('00000000-0000-4000-8000-00000000000b', 'moderator');
select is((select roles from public.admin_find_users('bora')), array['traveler', 'moderator'], 'moderator role given');

-- Places
select public.admin_create_place('Yayla Kamp', 'campsite', 30.5000, 36.5000, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'public');
select public.admin_create_place('Yayla Kamp Alanı', 'campsite', 30.5005, 36.5002, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'public');
create temp table ids on commit drop as
select (select id from public.places where name = 'Yayla Kamp') as keep, (select id from public.places where name = 'Yayla Kamp Alanı') as dup;
select is((select count(*)::int from public.admin_find_places('yayla')), 2, 'place search');

select tests.as_superuser();
insert into public.saved_places (user_id, place_id) select '00000000-0000-4000-8000-00000000000a', dup from ids;
insert into public.saved_places (user_id, place_id) select '00000000-0000-4000-8000-00000000000b', dup from ids;
insert into public.saved_places (user_id, place_id) select '00000000-0000-4000-8000-00000000000b', keep from ids;
insert into public.place_reviews (place_id, user_id, rating, body, updated_at) select dup, '00000000-0000-4000-8000-00000000000a', 5, 'çok iyi', '2026-11-01' from ids;
insert into public.place_reviews (place_id, user_id, rating, body) select dup, '00000000-0000-4000-8000-00000000000b', 2, 'kopya' from ids;
insert into public.place_reviews (place_id, user_id, rating, body) select keep, '00000000-0000-4000-8000-00000000000b', 4, 'asıl' from ids;
insert into public.routes (id, owner_id, title) values ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Rota');
insert into public.route_stops (route_id, position, name, place_id, lng, lat) select '70000000-0000-4000-8000-000000000001', 0, 'Kamp', dup, 30.5005, 36.5002 from ids;

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select throws_ok($$ select public.admin_merge_place((select dup from ids), (select dup from ids)) $$, '23514', null, 'not into itself');
select lives_ok($$ select public.admin_merge_place((select dup from ids), (select keep from ids), 'aynı yer') $$, 'merge');
select tests.as_superuser();
select is((select status::text || ':' || (merged_into_id = (select keep from ids))::text from public.places where id = (select dup from ids)), 'merged:true', 'duplicate is marked merged, not deleted');
select is((select count(*)::int from public.saved_places where place_id = (select keep from ids)), 2, 'saves moved (no double save)');
select is((select count(*)::int from public.saved_places where place_id = (select dup from ids)), 1, 'the double save stays with the merged place');
select is((select body from public.place_reviews where place_id = (select keep from ids) and user_id = '00000000-0000-4000-8000-00000000000b'), 'asıl', 'kept place keeps its own review');
select is((select updated_at::date from public.place_reviews where body = 'çok iyi' and place_id = (select keep from ids)), '2026-11-01'::date, 'moved review keeps its date');
select is((select place_id from public.route_stops), (select keep from ids), 'route stop points at the kept place');
select is((select metadata ->> 'reviews' from public.moderation_logs where action = 'merge'), '1', 'merge is logged with counts');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select throws_ok($$ select public.admin_merge_place((select keep from ids), (select dup from ids)) $$, '23514', null, 'cannot merge into a merged place');

-- Reviews
select is((select count(*)::int from public.admin_reviews('all', 'çok')), 1, 'review search');
select public.admin_set_review_status((select id from public.place_reviews where body = 'çok iyi'), 'hidden', 'reklam');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.upsert_review((select keep from ids), 4::smallint, 'düzenledim');
select tests.as_superuser();
select is((select status from public.place_reviews where user_id = '00000000-0000-4000-8000-00000000000a'), 'hidden', 'author edit keeps a hidden review hidden');
select is((select to_status from public.moderation_logs where entity_type = 'review'), 'hidden', 'hide is logged');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select throws_ok($$ select public.admin_set_review_status((select id from public.place_reviews limit 1), 'deleted') $$, '23514', null, 'unknown status refused');

select * from finish();
rollback;
