begin;
\ir helpers.psql
select plan(9);

-- Guests may only call what they need.
select ok(has_function_privilege('anon', 'public.is_username_available(text)', 'execute'), 'anon can check username availability');
select ok(not has_function_privilege('anon', 'public.assign_role(uuid, public.app_role)', 'execute'), 'anon cannot execute assign_role');
select ok(not has_function_privilege('anon', 'public.revoke_role(uuid, public.app_role)', 'execute'), 'anon cannot execute revoke_role');
select ok(not has_function_privilege('anon', 'public.record_consent(public.consent_type, text)', 'execute'), 'anon cannot execute record_consent');
select ok(not has_function_privilege('anon', 'public.revoke_consent(public.consent_type)', 'execute'), 'anon cannot execute revoke_consent');

-- Table privileges for guests.
select ok(not has_table_privilege('anon', 'public.profiles', 'insert'), 'anon cannot insert profiles');
select ok(not has_table_privilege('anon', 'public.user_roles', 'select'), 'anon cannot read roles');
select ok(not has_table_privilege('anon', 'public.consents', 'select'), 'anon cannot read consents');

-- RLS is enabled on every table in public.
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  0, 'every public table has RLS enabled');

select * from finish();
rollback;
