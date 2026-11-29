-- Gezgin — Supabase grants EXECUTE on public functions to anon by default.
-- Only functions meant for guests stay callable by anon. Defense in depth:
-- each function also checks the caller internally.

revoke execute on function public.assign_role(uuid, public.app_role) from anon;
revoke execute on function public.revoke_role(uuid, public.app_role) from anon;
revoke execute on function public.record_consent(public.consent_type, text) from anon;
revoke execute on function public.revoke_consent(public.consent_type) from anon;

-- Future functions in public are NOT executable by anon unless granted explicitly.
alter default privileges in schema public revoke execute on functions from anon;
alter default privileges in schema public revoke execute on functions from public;
