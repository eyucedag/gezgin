begin;
\ir helpers.psql
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-00000000000c', 'admin');

-- Guests cannot report.
select tests.as_anon();
select throws_ok($$ select public.report_client_error('global', 'x') $$, '42501', null, 'guests cannot call the report function');

-- A signed-in user reports; the row carries no user reference.
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is(public.report_client_error('render', 'TypeError: undefined is not a function', 'at Foo', '/route/:id', true, '1.0.0', 'upd-1', 'ios', '18.1', 'iPhone 15'), true, 'a user can report an error');
select is(public.report_client_error('weird', repeat('m', 900), null, null, false, null, null, 'symbian'), true, 'unknown values are normalised, long text is cut');
select is(public.report_client_error('global', '   '), false, 'an empty message is ignored');
select is((select count(*)::int from public.client_errors), 0, 'a user cannot read error reports');
select throws_ok($$ insert into public.client_errors (source, message) values ('global', 'direct') $$, '42501', null, 'a user cannot insert directly');

-- Rate limit: 30 an hour, then dropped quietly.
select is((select count(*)::int from generate_series(1, 40) g where public.report_client_error('global', 'loop ' || g)), 28, 'reports over 30 an hour are dropped without an error');

-- Admin view.
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select is((select count(*)::int from public.client_errors), 30, 'an admin reads all reports');
select is((select source || '/' || coalesce(platform, '-') || '/' || char_length(message) from public.client_errors where message like 'mmm%'), 'global/-/500', 'source and platform were normalised, message cut to 500');
select ok(not exists (
  select 1 from information_schema.columns where table_schema = 'public' and table_name = 'client_errors' and column_name like '%user%'
), 'the table has no user column');

-- Retention: 90 days.
select tests.as_superuser();
insert into public.client_errors (source, message, created_at) values ('global', 'old', now() - interval '91 days');
select lives_ok($$ select private.purge_expired_data() $$, 'the purge runs');
select is((select count(*)::int from public.client_errors where message = 'old'), 0, 'reports older than 90 days are removed');

select * from finish();
