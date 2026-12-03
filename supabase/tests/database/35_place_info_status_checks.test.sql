begin;
\ir helpers.psql
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid'),
  ('00000000-0000-4000-8000-0000000000ad', 'admin@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora', '{car}'),
  ('00000000-0000-4000-8000-00000000000c', 'cem', 'Cem', '{car}'),
  ('00000000-0000-4000-8000-0000000000ad', 'denetci', 'Denetçi', '{car}');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select public.admin_create_place('Yayla Kamp', 'campsite', 30.5, 36.5, 'site_visit', 'Ziyaret', '', '{}'::jsonb, 'public');
create temp table pl on commit drop as select id from public.places where name = 'Yayla Kamp';
grant select on pl to authenticated;

-- Admin info
select lives_ok($$ select public.admin_set_place_info((select id from pl), ' 08:00–20:00 ', array[6,5,7,5]::smallint[], 'paid', '150 TL / gece') $$, 'admin sets hours, season, price');
select is((select season_months from public.places where id = (select id from pl)), array[5,6,7]::smallint[], 'months sorted and deduplicated');
select is((select opening_hours from public.places where id = (select id from pl)), '08:00–20:00', 'hours trimmed');
select lives_ok($$ select public.admin_set_place_info((select id from pl), '', array[1,2,3,4,5,6,7,8,9,10,11,12]::smallint[], null, '') $$, 'clear');
select is((select (opening_hours, season_months, price_kind, price_note)::text from public.places where id = (select id from pl)), '(,,,)', 'empty / all-year are stored as unknown');
select is((select count(*)::int from public.moderation_logs where action = 'set_info'), 2, 'changes are logged');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ select public.admin_set_place_info((select id from pl), 'x', null, null, null) $$, '42501', null, 'travelers cannot set info');
select public.confirm_place_status((select id from pl), true);
select is((select count(*)::int from public.place_status_checks), 0, 'checks are not readable directly (RLS, no policy)');

-- Open / closed
select public.confirm_place_status((select id from pl), true);
select public.confirm_place_status((select id from pl), false); -- changed mind the same day: one answer
select is((public.place_detail((select id from pl)) ->> 'my_check_today')::boolean, false, 'my answer for today (last one wins)');
select is((public.place_detail((select id from pl)) ->> 'closed_reports')::int, 1, 'one closed report');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.confirm_place_status((select id from pl), false);
select tests.as_superuser();
select is((select count(*)::int from public.notifications where type = 'admin_place_maybe_closed'), 0, 'two closed: no alert yet');
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select public.confirm_place_status((select id from pl), false);
select tests.as_superuser();
select is((select count(*)::int from public.notifications where type = 'admin_place_maybe_closed'), 1, 'three closed: admins alerted once');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.confirm_place_status((select id from pl), true);
select ok((public.place_detail((select id from pl)) ->> 'last_open_at') is not null, 'last "open" date shown');
select tests.as_anon();
select throws_ok($$ select public.confirm_place_status((select id from pl), true) $$, '42501', null, 'guests cannot answer');

select * from finish();
rollback;
