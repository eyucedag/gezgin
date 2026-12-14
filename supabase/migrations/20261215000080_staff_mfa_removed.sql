-- Owner decision (2026-12-15): two-step verification for staff is removed.
-- private.has_role goes back to its original definition (role row only, no aal2 requirement). No data is touched.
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
  );
$$;
