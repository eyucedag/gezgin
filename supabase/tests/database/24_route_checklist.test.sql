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
select lives_ok($$ select public.add_route_checklist_item('70000000-0000-4000-8000-000000000001', ' Çadır ') $$, 'owner adds an item');
select public.add_route_checklist_item('70000000-0000-4000-8000-000000000001', 'Powerbank');
select public.set_route_checklist_item((select id from public.route_checklist_items where text = 'Çadır'), true);
select is((select array_agg(text || ':' || done order by position) from public.route_checklist_items), '{Çadır:true,Powerbank:false}', 'items in order, one checked');
select throws_ok($$ select public.add_route_checklist_item('70000000-0000-4000-8000-000000000001', '') $$, '23514', null, 'empty item rejected');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.route_checklist_items), 0, 'others cannot read the list');
select throws_ok($$ select public.add_route_checklist_item('70000000-0000-4000-8000-000000000001', 'Hack') $$, 'P0002', null, 'others cannot add');
select throws_ok($$ select public.delete_route_checklist_item((select id from public.route_checklist_items limit 1)) $$, 'P0002', null, 'others cannot delete');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.delete_route_checklist_item((select id from public.route_checklist_items where text = 'Powerbank'));
select is((select count(*)::int from public.route_checklist_items), 1, 'owner deletes');

select * from finish();
rollback;
