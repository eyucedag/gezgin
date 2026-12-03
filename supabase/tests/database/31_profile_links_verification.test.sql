begin;
\ir helpers.psql
select plan(13);

insert into auth.users (id, email, created_at) values
  ('00000000-0000-4000-8000-0000000000ad', 'mod@test.invalid', now()),
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid', now() - interval '60 days'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid', now());
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'moderator');
insert into public.profiles (id, username, display_name, travel_styles, visibility) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe I.', '{tent}', 'public'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora İ.', '{car}', 'public');

-- Links
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ update public.profiles set links = '[{"kind":"instagram","url":"https://instagram.com/ayse"},{"kind":"website","url":"https://ayse.example"}]' where id = auth.uid() $$, 'valid links saved');
select throws_ok($$ update public.profiles set links = '[{"kind":"instagram","url":"https://evil.example/x"}]' where id = auth.uid() $$, '23514', null, 'instagram link must be instagram.com');
select throws_ok($$ update public.profiles set links = '[{"kind":"website","url":"http://a.example"}]' where id = auth.uid() $$, '23514', null, 'https only');
select throws_ok($$ update public.profiles set is_verified = true where id = auth.uid() $$, '42501', null, 'badge cannot be self-set');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select jsonb_array_length(links) from public.profile_extras('00000000-0000-4000-8000-00000000000a')), 2, 'others see the links');

-- Verification
select throws_ok($$ select public.request_verification('') $$, '23514', null, 'new account not eligible');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select is((public.my_verification() ->> 'eligible')::boolean, false, 'no activity yet');
select tests.as_superuser();
update public.app_settings set value = '0' where key in ('verification_min_approved_places');
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.request_verification('Kamp rehberiyim') $$, 'eligible user applies');
select throws_ok($$ select public.request_verification('') $$, 'P0409', null, 'one pending request');
select throws_ok($$ select public.mod_review_verification((select id from public.verification_requests limit 1), true, '') $$, '42501', null, 'users cannot approve');
select tests.as_user('00000000-0000-4000-8000-0000000000ad');
select lives_ok($$ select public.mod_review_verification((select id from public.mod_verification_requests() limit 1), true, 'Tebrikler') $$, 'moderator approves');
select is((select is_verified from public.profile_extras('00000000-0000-4000-8000-00000000000a')), true, 'badge shown');
select tests.as_superuser();
select is((select count(*)::int from public.notifications where user_id = '00000000-0000-4000-8000-00000000000a' and type = 'verification_approved'), 1, 'user notified');

select * from finish();
rollback;
