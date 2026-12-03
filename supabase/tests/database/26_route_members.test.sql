begin;
\ir helpers.psql
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem K.', '{car}');
insert into public.follows (follower_id, followee_id, status) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b', 'accepted'),
  ('00000000-0000-4000-8000-00000000000b', '00000000-0000-4000-8000-00000000000a', 'accepted'),
  ('00000000-0000-4000-8000-00000000000c', '00000000-0000-4000-8000-00000000000a', 'accepted');
insert into public.routes (id, owner_id, title) values ('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Likya');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.invite_to_route('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000c') $$, '23514', null, 'only mutual followers');
select lives_ok($$ select public.invite_to_route('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000b') $$, 'owner invites a mutual follower');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.notifications where type = 'route_invite'), 1, 'invitee is notified');
select is((select title from public.my_route_invites()), 'Likya', 'invite listed');
select is((select count(*)::int from public.routes), 0, 'not readable before accepting');
select throws_ok($$ select public.add_route_checklist_item('70000000-0000-4000-8000-000000000001', 'Çadır') $$, 'P0002', null, 'cannot edit before accepting');
select public.respond_route_invite('70000000-0000-4000-8000-000000000001', true);
select is((select count(*)::int from public.routes), 1, 'member reads the route');
select lives_ok($$ select public.save_route('70000000-0000-4000-8000-000000000001', 'Likya Yolu', 'hiking', null, null, 'not', '[{"name":"Fethiye","lng":29.1,"lat":36.6}]'::jsonb) $$, 'member edits stops and notes');
select lives_ok($$ select public.add_route_checklist_item('70000000-0000-4000-8000-000000000001', 'Çadır') $$, 'member edits the list');
select throws_ok($$ select public.invite_to_route('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000c') $$, 'P0002', null, 'members cannot invite');
select throws_ok($$ select public.delete_route('70000000-0000-4000-8000-000000000001') $$, 'P0002', null, 'members cannot delete the route');
select is((select array_agg(role) from public.route_people('70000000-0000-4000-8000-000000000001')), '{owner,accepted}', 'people with roles');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((select count(*)::int from public.notifications where type = 'route_invite_accepted'), 1, 'owner told about acceptance');
select public.remove_route_member('70000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000b');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.routes), 0, 'removed member loses access');

select * from finish();
rollback;
