begin;
\ir helpers.psql
select plan(11);

truncate public.admin_areas;
insert into public.admin_areas (code, level, country_code, name_tr, geom) values
  ('TR-34', 1, 'TUR', 'İstanbul', extensions.st_multi(extensions.st_makeenvelope(28, 40.8, 29.9, 41.6, 4326))),
  ('TR-06', 1, 'TUR', 'Ankara', extensions.st_multi(extensions.st_makeenvelope(31.5, 39, 34, 40.7, 4326)));
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'mod@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'moderator');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.mod_save_area_alert(null, 'Yol kapalı', '', 'warning', '{TR-34}', null, null, null, 24) $$, '42501', null, 'travelers cannot publish');

select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select lives_ok($$ select public.mod_save_area_alert(null, 'Orman yangını', 'Bölgeden uzak durun', 'danger', '{TR-34}', null, null, null, 24) $$, 'province alert');
select lives_ok($$ select public.mod_save_area_alert(null, 'Ayı görüldü', '', 'warning', null, 32.8, 39.9, 10, 6) $$, 'circle alert');
select throws_ok($$ select public.mod_save_area_alert(null, 'Hatalı', '', 'info', '{TR-99}', null, null, null, 6) $$, '23514', null, 'unknown province rejected');
select throws_ok($$ select public.mod_save_area_alert(null, 'Uzun', '', 'info', '{TR-34}', null, null, null, 24 * 40) $$, '23514', null, 'too long rejected');
select throws_ok($$ select public.mod_save_area_alert(null, 'İkisi', '', 'info', '{TR-34}', 29.0, 41.0, 5, 6) $$, '23514', null, 'one area only');

select tests.as_anon();
select is((select count(*)::int from public.area_alerts_for(29.0, 41.0)), 1, 'alert at my position');
select is((select at_me from public.area_alerts_for(29.0, 41.0)), true, 'marked as at my position');
select is((select area_label from public.area_alerts_for(29.0, 41.0)), 'İstanbul', 'province names');
select is((select count(*)::int from public.area_alerts_for(null, null, 32.0, 39.5, 33.5, 40.5)), 1, 'alert in the map area (circle)');
select is((select count(*)::int from public.area_alerts_for(40.0, 38.0)), 0, 'nothing elsewhere');

select * from finish();
rollback;
