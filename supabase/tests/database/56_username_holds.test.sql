begin;
\ir helpers.psql
select plan(10);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'c@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora', '{car}');

-- Ayşe renames herself: her old name is held.
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.change_username('ayse.yolda');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is(public.is_username_available('ayse'), false, 'an old name is not offered to others');
select throws_ok($$ select public.change_username('ayse') $$, '23505', null, 'others cannot rename to a held name');
select tests.as_anon();
select is(public.is_username_available('ayse'), false, 'guests (sign-up) see it as taken');

-- A new account cannot be created with it.
select tests.as_user('00000000-0000-4000-8000-00000000000c');
select throws_ok(
  $$ insert into public.profiles (id, username, display_name, travel_styles) values ('00000000-0000-4000-8000-00000000000c', 'ayse', 'C', '{tent}') $$,
  '23505', null, 'new accounts cannot take a held name');

-- The direct table is closed to users.
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select throws_ok($$ select * from public.username_holds $$, '42501', null, 'users cannot read the holds');

-- Ayşe may return to it (after the 10-day wait); that frees the hold.
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is(public.is_username_available('ayse'), true, 'the previous owner may take it back');
select tests.as_superuser();
update public.profiles set username_changed_at = now() - interval '11 days' where id = '00000000-0000-4000-8000-00000000000a';
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.change_username('ayse');
select tests.as_superuser();
select is((select username from public.profiles where id = '00000000-0000-4000-8000-00000000000a'), 'ayse', 'returned to the old name');
select is((select count(*)::int from public.username_holds where username = 'ayse'), 0, 'returning frees her own hold');
select is((select released_at > now() + interval '29 days' from public.username_holds where username = 'ayse.yolda'), true, 'the name she left is held for 30 days');

-- After 30 days the hold is purged and the name is free.
select private.purge_expired_data(now() + interval '31 days');
select is((select count(*)::int from public.username_holds), 0, 'expired holds are purged');

select * from finish();
rollback;
