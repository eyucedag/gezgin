begin;
\ir helpers.psql
select plan(10);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'mod@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'moderator');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.mod_save_emergency_point(null, 'hospital', 'Devlet Hastanesi', '112', 29.0, 41.0) $$, '42501', null, 'travelers cannot add points');
select throws_ok($$ select count(*) from public.emergency_points $$, '42501', null, 'table not readable directly');

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select lives_ok($$ select public.mod_save_emergency_point(null, 'hospital', ' Devlet Hastanesi ', '0212 000 00 00', 29.0, 41.0) $$, 'moderator adds a point');
select throws_ok($$ select public.mod_save_emergency_point(null, 'police', 'Karakol', 'abc;drop', 29.0, 41.0) $$, '23514', null, 'phone is validated');
select public.mod_save_emergency_point((select id from public.emergency_points_in_bbox(28, 40, 30, 42)), 'fire_station', 'İtfaiye', null, 29.1, 41.1);
select is((select kind::text from public.emergency_points_in_bbox(28, 40, 30, 42)), 'fire_station', 'moderator edits a point');
select is((select count(*)::int from public.moderation_logs where entity_type = 'emergency_point'), 2, 'changes are logged');

select tests.as_anon();
select is((select count(*)::int from public.emergency_points_in_bbox(28, 40, 30, 42)), 1, 'guests see points in the map area');
select is((select count(*)::int from public.emergency_points_in_bbox(30, 40, 31, 42)), 0, 'nothing outside the area');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.mod_delete_emergency_point((select id from public.emergency_points_in_bbox(28, 40, 30, 42))) $$, '42501', null, 'travelers cannot delete');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select lives_ok($$ select public.mod_delete_emergency_point((select id from public.emergency_points_in_bbox(28, 40, 30, 42))) $$, 'moderator deletes');

select * from finish();
rollback;
