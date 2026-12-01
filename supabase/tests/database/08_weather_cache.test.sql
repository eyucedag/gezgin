begin;
\ir helpers.psql
select plan(2);
insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid');
select tests.as_anon();
select throws_ok($$ select count(*) from public.weather_cache $$, '42501', null, 'guests cannot read the weather cache');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select throws_ok($$ insert into public.weather_cache (cell, payload, expires_at) values ('37.03,27.43', '{}', now()) $$, '42501', null, 'users cannot write the weather cache');
select * from finish();
rollback;
