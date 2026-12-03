begin;
\ir helpers.psql
select plan(8);

truncate public.admin_areas;
insert into public.admin_areas (code, level, country_code, name_tr, geom) values
  ('TR-34', 1, 'TUR', 'İstanbul', extensions.st_multi(extensions.st_makeenvelope(28, 40.8, 29.9, 41.6, 4326)));
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000ad', 'mod@test.invalid'),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'moderator');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}');

-- Account deletion with moderation log rows
insert into public.moderation_logs (actor_id, entity_type, entity_id, action)
values ('00000000-0000-4000-8000-00000000000a', 'profile', 'x', 'change_username');
select throws_ok($$ update public.moderation_logs set note = 'x' $$, '42501', null, 'logs stay append-only');
select throws_ok($$ update public.moderation_logs set actor_id = null, note = 'x' $$, '42501', null, 'only a plain actor reset is allowed');
select lives_ok($$ delete from auth.users where id = '00000000-0000-4000-8000-00000000000a' $$, 'user with log rows can be deleted');
select is((select count(*)::int from public.moderation_logs where action = 'change_username' and actor_id is null), 1, 'log row kept without actor');

-- Alert edit after days
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.mod_save_area_alert(null, 'Orman yangını', '', 'danger', '{TR-34}', null, null, null, 24);
select tests.as_superuser();
update public.area_alerts set starts_at = now() - interval '10 days', ends_at = now() + interval '1 day';
create temp table alert_ids as select id from public.area_alerts;
grant select on alert_ids to authenticated;
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select lives_ok($$ select public.mod_save_area_alert((select id from alert_ids), 'Orman yangını', '', 'danger', '{TR-34}', null, null, null, 24 * 31) $$, 'old alert can be extended to 31 days');

-- Wide map views still find alerts
select tests.as_anon();
select is((select count(*)::int from public.area_alerts_for(null, null, -180, -85, 180, 85)), 1, 'world view');
select is((select count(*)::int from public.area_alerts_for(null, null, 20, 30, 50, 50)), 1, 'regional view');
select is((select count(*)::int from public.area_alerts_for(null, null, 100, 30, 120, 50)), 0, 'elsewhere');

select * from finish();
rollback;
