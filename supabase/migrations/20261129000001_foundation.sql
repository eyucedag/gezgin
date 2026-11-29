-- Gezgin — foundation: extensions, private helper schema, shared enums.
-- Docs: docs/DATABASE_SCHEMA.md §1

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists postgis with schema extensions;

-- Internal helpers. Not in the API's exposed schemas; only EXECUTE is granted where needed.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Enums. Keep in sync with packages/shared/src/constants.ts (guarded by a unit test).
create type public.app_role as enum ('traveler', 'verified_traveler', 'moderator', 'admin', 'business_owner');
create type public.travel_style as enum (
  'tent', 'caravan', 'bicycle', 'motorcycle', 'car', 'walking', 'public_transport', 'hitchhiking', 'mixed'
);
create type public.consent_type as enum ('terms', 'privacy_notice', 'location', 'cross_border_transfer', 'marketing');
create type public.profile_visibility as enum ('public', 'members', 'private');
create type public.messaging_policy as enum ('everyone', 'verified_only', 'nobody');
