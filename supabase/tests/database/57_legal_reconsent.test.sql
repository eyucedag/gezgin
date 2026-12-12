begin;
\ir helpers.psql
select plan(11);

-- Sign-up stores one version per text.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid',
   '{"consents": {"terms": true, "privacy_notice": true, "cross_border_transfer": true}, "consents_version": "old", "consents_versions": {"terms": "t1", "privacy_notice": "p1"}}'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid', '{"consents": {"terms": true}, "consents_version": "v0"}');
select is((select version from public.consents where user_id = '00000000-0000-4000-8000-00000000000a' and consent_type = 'terms'), 't1', 'per-text version at sign-up');
select is((select version from public.consents where user_id = '00000000-0000-4000-8000-00000000000a' and consent_type = 'cross_border_transfer'), 'old', 'falls back to the single version');
select is((select version from public.consents where user_id = '00000000-0000-4000-8000-00000000000b'), 'v0', 'older apps (one version) still work');

-- Accepting a new version keeps the old row as history.
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.accept_legal_updates('{"terms": "t2", "privacy_notice": "p1"}');
select tests.as_superuser();
select is(
  (select array_agg(version || ':' || (replaced_at is not null)::text order by id) from public.consents
    where user_id = '00000000-0000-4000-8000-00000000000a' and consent_type = 'terms'),
  array['t1:true', 't2:false'], 'old version replaced, new one active');
select is((select count(*)::int from public.consents where user_id = '00000000-0000-4000-8000-00000000000a' and consent_type = 'privacy_notice'), 1, 'an already accepted version adds nothing');

-- Accepting again is harmless.
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select lives_ok($$ select public.accept_legal_updates('{"terms": "t2"}') $$, 'repeat acceptance is a no-op');
select throws_ok($$ select public.accept_legal_updates('{"age_confirmation": "x"}') $$, '22023', null, 'only the three texts can be updated');
select throws_ok($$ select public.accept_legal_updates('{"terms": ""}') $$, '22023', null, 'empty version refused');
select tests.as_anon();
select throws_ok($$ select public.accept_legal_updates('{"terms": "t3"}') $$, '42501', null, 'guests cannot call it');

-- Withdrawing touches only the current row; users see only their own rows.
select tests.as_user('00000000-0000-4000-8000-00000000000a');
select public.revoke_consent('terms');
select tests.as_superuser();
select is((select count(*)::int from public.consents where user_id = '00000000-0000-4000-8000-00000000000a' and consent_type = 'terms' and revoked_at is not null), 1, 'withdrawal marks only the current row');
select tests.as_user('00000000-0000-4000-8000-00000000000b');
select is((select count(*)::int from public.consents), 1, 'users read only their own consents');

select * from finish();
rollback;
