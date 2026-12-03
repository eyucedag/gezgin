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
select lives_ok($$ select public.save_route_budget_item(null, '70000000-0000-4000-8000-000000000001', 'accommodation', 'Kamp', 450.555, 'Kabak') $$, 'owner adds');
select public.save_route_budget_item(null, '70000000-0000-4000-8000-000000000001', 'food', 'Market', 300, '');
select is((select sum(amount) from public.route_budget_items), 750.56::numeric, 'amounts rounded and summed');
select is((select stop_name from public.route_budget_items where title = 'Market'), null, 'empty stop is null');
select throws_ok($$ select public.save_route_budget_item(null, '70000000-0000-4000-8000-000000000001', 'food', 'Eksi', -5, null) $$, '23514', null, 'negative rejected');
select public.set_route_people('70000000-0000-4000-8000-000000000001', 3::smallint);
select is((select people_count from public.routes), 3::smallint, 'people count set');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.route_budget_items), 0, 'others cannot read');
select throws_ok($$ select public.set_route_people('70000000-0000-4000-8000-000000000001', 2::smallint) $$, 'P0002', null, 'others cannot change');

select * from finish();
rollback;
