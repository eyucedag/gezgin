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
select lives_ok($$ select public.add_route_checklist('70000000-0000-4000-8000-000000000001', ' Kamp ') $$, 'owner adds a list');
select public.add_route_checklist('70000000-0000-4000-8000-000000000001', 'Belgeler');
select public.add_route_checklist_list_item((select id from public.route_checklists where title = 'Kamp'), 'Çadır');
select public.add_route_checklist_list_item((select id from public.route_checklists where title = 'Belgeler'), 'Pasaport');
select is((select array_agg(l.title || ':' || i.text order by l.position) from public.route_checklist_items i join public.route_checklists l on l.id = i.list_id), '{Kamp:Çadır,Belgeler:Pasaport}', 'items belong to their lists');
select public.edit_route_checklist_item((select id from public.route_checklist_items where text = 'Çadır'), ' Çadır + kazık ');
select is((select text from public.route_checklist_items where list_id = (select id from public.route_checklists where title = 'Kamp')), 'Çadır + kazık', 'an item can be edited');
select public.rename_route_checklist((select id from public.route_checklists where title = 'Belgeler'), 'Evraklar');
select public.delete_route_checklist((select id from public.route_checklists where title = 'Kamp'));
select is((select array_agg(title) from public.route_checklists), '{Evraklar}', 'renamed; deleted list is gone');
select is((select count(*)::int from public.route_checklist_items), 1, 'deleting a list removes its items');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.route_checklists), 0, 'others cannot read the lists');
select throws_ok($$ select public.add_route_checklist('70000000-0000-4000-8000-000000000001', 'Hack') $$, 'P0002', null, 'others cannot add a list');

select * from finish();
rollback;
