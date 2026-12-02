begin;
\ir helpers.psql
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-0000000000ad', 'yetkili', 'Y', '{car}'),
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_create_place('Yayla Evi', 'lodging', 30.5234, 36.5234, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'approximate');
select public.admin_create_place('Gizli Mağara', 'cave', 30.6, 36.6, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'restricted');
-- Place ids for the tests (approximate / restricted places are not readable directly by users).
select tests.as_superuser();
create temp table t_ids as select name, id from public.places;
grant select on t_ids to authenticated;

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.save_route(null, 'Likya Yolu 1. gün', 'hiking', date '2027-04-01', date '2027-04-02', '',
  ('[{"name":"Ovacık","lng":29.12,"lat":36.55},{"place_id":"' || (select id from t_ids where name = 'Yayla Evi') || '","stop_type":"overnight"},{"name":"Faralya","lng":29.13,"lat":36.49}]')::jsonb) $$,
  'user creates a route with stops');
select is((select count(*)::int from public.route_stops), 3, 'stops saved');
select is((select (name, lng, lat, stop_type)::text from public.route_stops where position = 1), '("Yayla Evi",30.52,36.52,overnight)',
  'place stop uses the place name and its public (snapped) point');
select throws_ok($$ select public.save_route(null, 'X yolu', 'hiking', date '2027-04-02', date '2027-04-01', '', '[]') $$, '23514', null, 'end date cannot be before start');
select throws_ok($$ select public.save_route(null, 'X yolu', 'hiking', null, null, '',
  ('[{"place_id":"' || (select id from t_ids where name = 'Gizli Mağara') || '"}]')::jsonb) $$, 'P0002', null, 'restricted places cannot be added');
select throws_ok($$ insert into public.routes (owner_id, title) values ('00000000-0000-4000-8000-00000000000a', 'x') $$, '42501', null, 'routes only through RPCs');

-- Reorder / replace stops
select lives_ok($$ select public.save_route((select id from public.routes), 'Likya Yolu 1. gün', 'hiking', null, null, 'not',
  '[{"name":"Faralya","lng":29.13,"lat":36.49},{"name":"Ovacık","lng":29.12,"lat":36.55}]') $$, 'owner reorders stops');
select is((select array_agg(name order by position) from public.route_stops), array['Faralya', 'Ovacık'], 'new order stored');
select lives_ok($$ select public.add_route_stop((select id from public.routes), (select id from t_ids where name = 'Yayla Evi')) $$, 'add a place to the end');

-- Privacy
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.routes), 0, 'routes are private to their owner');
select throws_ok($$ select public.delete_route((select id from public.routes limit 1)) $$, 'P0002', null, 'others cannot delete');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.delete_route((select id from public.routes)) $$, 'owner deletes the route');

select * from finish();
rollback;
