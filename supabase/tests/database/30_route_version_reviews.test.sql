begin;
\ir helpers.psql
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}');
insert into public.routes (id, owner_id, title) values ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Likya');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.save_route_checked('70000000-0000-4000-8000-000000000001', 'Likya', 'walking', null, null, '', '[{"name":"Fethiye","stop_type":"waypoint","lng":29.1,"lat":36.6,"note":""}]', 0) $$, 'save from the current version');
select is((select stops_version from public.routes), 1, 'version bumped');
select throws_ok($$ select public.save_route_checked('70000000-0000-4000-8000-000000000001', 'Likya', 'walking', null, null, '', '[]', 0) $$, 'P0412', null, 'stale version refused');
select lives_ok($$ select public.save_route_checked('70000000-0000-4000-8000-000000000001', 'Likya', 'walking', null, null, '', '[]', null) $$, 'save anyway');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select throws_ok($$ select public.save_route_checked('70000000-0000-4000-8000-000000000001', 'X', 'walking', null, null, '', '[]', 0) $$, 'P0002', null, 'others still get not found');

-- Review pages
select tests.as_superuser();
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_create_place('Yayla Evi', 'lodging', 30.52, 36.52, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'public');
select tests.as_superuser();
insert into public.place_reviews (user_id, place_id, rating, body, updated_at)
select u, (select id from public.places limit 1), 4, 'r', now() - (n || ' minutes')::interval
from (values ('00000000-0000-4000-8000-00000000000a'::uuid, 1), ('00000000-0000-4000-8000-00000000000b'::uuid, 2), ('00000000-0000-4000-8000-0000000000ad'::uuid, 3)) v(u, n);
create temp table pg1 as select * from public.place_review_page((select id from public.places limit 1), null, null, 2);
select is((select count(*)::int from pg1), 2, 'first page');
select is((select count(*)::int from public.place_review_page((select id from public.places limit 1),
  (select min(updated_at) from pg1), (select id from pg1 order by updated_at limit 1), 2)), 1, 'second page has the rest');

select * from finish();
rollback;
