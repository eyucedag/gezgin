begin;
\ir helpers.psql
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora', '{car}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-00000000000c', 'admin');
insert into public.profile_names (user_id, first_name, last_name) values ('00000000-0000-4000-8000-00000000000a', 'Ayşe', 'Yılmaz');
insert into public.equipment (id, owner_id, name) values ('72000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-00000000000a', 'Çadır');

-- Requests
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.submit_data_request('access', 'Hangi verilerim tutuluyor?') $$, 'a user can send a request');
select throws_ok($$ select public.submit_data_request('nonsense', 'x') $$, '23514', null, 'unknown kind is refused');
select throws_ok($$ select public.submit_data_request('other', '   ') $$, '23514', null, 'empty details are refused');
select is((select count(*)::int from public.data_requests), 1, 'the requester sees their own request');
select ok((select due_at::date = (created_at + interval '30 days')::date from public.data_requests limit 1), 'due date is 30 days later');
select throws_ok($$ select public.admin_answer_data_request((select id from public.data_requests limit 1), 'yanıt') $$, '42501', null, 'a non-admin cannot answer');

select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.data_requests), 0, 'others cannot see the request');

select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.data_requests), 1, 'an admin sees the request');
select lives_ok($$ select public.admin_answer_data_request((select id from public.data_requests limit 1), 'Verilerini uygulamadan indirebilirsin.') $$, 'an admin answers');
reset role;
select is((select count(*)::int from public.notifications where user_id = '00000000-0000-4000-8000-00000000000a' and type = 'account_data_request_answered'), 1, 'the requester is notified');

-- Export
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((public.export_my_data() -> 'name' ->> 'last_name'), 'Yılmaz', 'export has the first and last name');
select is((select jsonb_array_length(public.export_my_data() -> 'equipment') + jsonb_array_length(public.export_my_data() -> 'data_requests')), 2, 'export has equipment and data requests');

select * from finish();
