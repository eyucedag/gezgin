begin;
\ir helpers.psql
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
insert into public.equipment (id, name, notes) values ('72000000-0000-4000-8000-000000000001', 'Çadır', 'Fermuar sert');
select lives_ok($$ insert into public.equipment_maintenance (equipment_id, done_on, note) values ('72000000-0000-4000-8000-000000000001', date '2026-11-01', 'Yıkandı') $$, 'owner logs maintenance');
select is((select count(*)::int from public.equipment_maintenance), 1, 'owner sees the log');
select is((select public.export_my_data() #>> '{equipment,0,maintenance,0,note}'), 'Yıkandı', 'equipment is in the data export');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.equipment), 0, 'others cannot see the equipment');
select throws_ok($$ insert into public.equipment_maintenance (equipment_id, done_on) values ('72000000-0000-4000-8000-000000000001', date '2026-11-02') $$, '42501', null, 'others cannot log maintenance on it');
select throws_ok($$ insert into public.equipment (owner_id, name) values ('00000000-0000-4000-8000-00000000000a', 'Hack') $$, '42501', null, 'cannot add equipment for someone else');

select * from finish();
