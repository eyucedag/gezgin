begin;
\ir helpers.psql
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-00000000000c', 'admin');
insert into public.data_requests (user_id, kind, details) values ('00000000-0000-4000-8000-00000000000a', 'access', 'bilgi');

-- Password-only session of an admin: no staff rights.
select tests.as_user_aal1('00000000-0000-4000-8000-00000000000c');
select is(private.has_role('admin'), false, 'admin role does not count without two-step verification');
select is(private.has_role('traveler'), true, 'other roles are unchanged');
select is((select count(*)::int from public.data_requests), 0, 'staff-only rows stay hidden');
select throws_ok($$ select public.admin_answer_data_request((select id from public.data_requests limit 1), 'x') $$, '42501', null, 'staff RPCs are refused');

-- Two-step verified session.
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is(private.has_role('admin'), true, 'admin role counts after two-step verification');
select is((select count(*)::int from public.data_requests), 1, 'staff can see staff rows');

select * from finish();
