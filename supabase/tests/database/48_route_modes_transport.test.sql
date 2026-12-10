begin;
\ir helpers.psql
select plan(1);

insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select set_config('t.r', public.save_route_v2(null, 'Ege adaları', '{bus,plane,ferry}', null, null, '', '[]', null)::text, false);
select is((select modes::text from public.routes where id = current_setting('t.r')::uuid), '{bus,plane,ferry}', 'bus, plane and sea travel types');

select * from finish();
