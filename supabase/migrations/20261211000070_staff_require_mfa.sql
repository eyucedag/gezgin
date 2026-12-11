-- KVKK (D): staff roles (admin, moderator) count only in sessions that passed two-step verification (TOTP, aal2).
-- Every admin/moderator check (RPCs, RLS, storage policies) goes through private.has_role, so a stolen password
-- alone no longer opens staff data. Other roles are unchanged. Recovery: remove the factor in the Supabase dashboard.
create or replace function private.has_role(check_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid()) and ur.role = check_role
  )
  and (
    check_role not in ('admin', 'moderator')
    or coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'aal', 'aal1') = 'aal2'
  );
$$;
