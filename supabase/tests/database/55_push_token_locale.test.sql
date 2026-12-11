begin;
\ir helpers.psql
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora', '{car}');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.register_push_token('ExponentPushToken[ayse-phone-0001]', 'ios');
select tests.as_superuser();
select is((select locale from public.push_tokens where token = 'ExponentPushToken[ayse-phone-0001]'), 'tr', 'new phones default to Turkish');

select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.set_push_token_locale('ExponentPushToken[ayse-phone-0001]', 'en') $$, 'owner sets English');
select throws_ok($$ select public.set_push_token_locale('ExponentPushToken[ayse-phone-0001]', 'de') $$, '22023', null, 'unsupported languages are refused');
select is((public.export_my_data() -> 'push_devices' -> 0 ->> 'locale'), 'en', 'download my data includes the device language');

-- Another account cannot change Ayşe's phone; guests cannot call the function.
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select public.set_push_token_locale('ExponentPushToken[ayse-phone-0001]', 'tr');
select tests.as_anon();
select throws_ok($$ select public.set_push_token_locale('ExponentPushToken[ayse-phone-0001]', 'tr') $$, '42501', null, 'guests cannot call it');
select tests.as_superuser();
select is((select locale from public.push_tokens where token = 'ExponentPushToken[ayse-phone-0001]'), 'en', 'other accounts cannot change it');

-- Re-registering (e.g. after reinstalling) keeps the stored language.
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.register_push_token('ExponentPushToken[ayse-phone-0001]', 'ios');
select tests.as_superuser();
select is((select locale from public.push_tokens where token = 'ExponentPushToken[ayse-phone-0001]'), 'en', 're-registering keeps the language');

select * from finish();
rollback;
