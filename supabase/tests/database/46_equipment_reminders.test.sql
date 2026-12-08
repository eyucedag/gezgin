begin;
\ir helpers.psql
select plan(3);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}');
insert into public.equipment (owner_id, name, next_maintenance_on) values
  ('00000000-0000-4000-8000-00000000000a', 'Çadır', date '2027-01-10'),
  ('00000000-0000-4000-8000-00000000000a', 'Ocak', date '2027-01-05'),
  ('00000000-0000-4000-8000-00000000000a', 'Tulum', null);

select is(private.send_equipment_reminders(date '2027-01-03'), 1, 'one item due in 7 days');
select is((select data ->> 'name' from public.notifications where type = 'equipment_maintenance_due'), 'Çadır', 'the right item');
select is(private.send_equipment_reminders(date '2027-01-04'), 1, 'and one day before');

select * from finish();
