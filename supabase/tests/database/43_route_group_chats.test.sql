begin;
\ir helpers.psql
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem', '{car}');
insert into public.routes (id, owner_id, title) values ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Likya');
insert into public.route_members (route_id, user_id, status) values
  ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000c', 'invited');

select is((select count(*)::int from public.conversations where route_id is not null), 0, 'no group while nobody has joined');
update public.route_members set status = 'accepted' where user_id = '00000000-0000-4000-8000-00000000000c';
insert into public.route_members (route_id, user_id, status) values ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000b', 'accepted');
select is((select count(*)::int from public.conversation_members m join public.conversations c on c.id = m.conversation_id where c.route_id is not null), 3, 'owner + accepted members are in the group');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select other_name from public.my_conversations() where route_id is not null), 'Likya', 'the group is listed under the route title before any message');
select lives_ok($$ select public.send_message('90000000-0000-4000-8000-000000000001', 'Merhaba', public.route_conversation('70000000-0000-4000-8000-000000000001')) $$, 'a member writes to the group');
select is((select can_send from public.conversation_detail(public.route_conversation('70000000-0000-4000-8000-000000000001'))), true, 'a member can send');
select is((select count(*)::int from public.conversation_people(public.route_conversation('70000000-0000-4000-8000-000000000001'))), 3, 'members see the people of the group');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select unread from public.my_conversations() where route_id is not null), 1, 'the owner sees the message as unread');
select public.remove_route_member('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000b');
reset role;
select set_config('t.conv', (select id::text from public.conversations where route_id is not null), false);

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.messages), 0, 'a member who left no longer reads the group');
select throws_ok($$ select public.send_message('90000000-0000-4000-8000-000000000002', 'Hey', current_setting('t.conv')::uuid) $$, 'P0002', null, 'and cannot write to it');

select * from finish();
