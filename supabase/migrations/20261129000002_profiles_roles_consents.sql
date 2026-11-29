-- Gezgin — profiles, roles, consents, audit log.
-- Docs: docs/DATABASE_SCHEMA.md §3.1, §3.11 · docs/SECURITY.md §3

---------------------------------------------------------------------------
-- Reserved usernames (keep in sync with packages/shared RESERVED_USERNAMES)
---------------------------------------------------------------------------
create or replace function private.is_reserved_username(name text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select lower(name) = any (array[
    'admin', 'administrator', 'moderator', 'mod', 'gezgin', 'support', 'destek', 'system', 'sistem',
    'root', 'help', 'yardim', 'official', 'resmi', 'null', 'undefined', 'me', 'settings', 'ayarlar'
  ]);
$$;

---------------------------------------------------------------------------
-- profiles (1:1 with auth.users; there is intentionally no public.users)
---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  display_name text not null,
  bio text not null default '',
  avatar_path text,
  languages text[] not null default '{}',
  travel_styles public.travel_style[] not null,
  interests text[] not null default '{}',
  visibility public.profile_visibility not null default 'public',
  messaging_policy public.messaging_policy not null default 'everyone',
  stats_visibility jsonb not null default '{}'::jsonb,
  trust_score integer not null default 0,
  is_verified boolean not null default false,
  locale text not null default 'tr',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint profiles_username_key unique (username),
  constraint profiles_username_format check (
    username ~ '^[a-z0-9_.]{3,30}$' and username !~ '(^\.|\.$|\.\.)'
  ),
  constraint profiles_username_not_reserved check (not private.is_reserved_username(username)),
  constraint profiles_display_name_len check (char_length(btrim(display_name)) between 1 and 60),
  constraint profiles_bio_len check (char_length(bio) <= 1000),
  constraint profiles_avatar_path_owner check (avatar_path is null or avatar_path like (id::text || '/%')),
  constraint profiles_travel_styles_len check (cardinality(travel_styles) between 1 and 9),
  constraint profiles_languages_allowed check (
    cardinality(languages) <= 10 and languages <@ array[
      'tr', 'en', 'de', 'fr', 'es', 'it', 'nl', 'pt', 'ru', 'ar', 'fa', 'ku', 'el', 'bg', 'ka', 'ja', 'zh'
    ]::text[]
  ),
  constraint profiles_interests_allowed check (
    cardinality(interests) <= 12 and interests <@ array[
      'nature', 'camping', 'hiking', 'cycling', 'culture', 'history', 'local_food', 'crafts',
      'photography', 'volunteering', 'sustainability', 'remote_work'
    ]::text[]
  ),
  constraint profiles_locale_format check (locale ~ '^[a-z]{2}$'),
  constraint profiles_stats_visibility_object check (jsonb_typeof(stats_visibility) = 'object')
);

comment on table public.profiles is 'Traveler profile, 1:1 with auth.users. trust_score / is_verified are server-managed.';

create index profiles_username_trgm_idx on public.profiles using gin (username extensions.gin_trgm_ops);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

---------------------------------------------------------------------------
-- user_roles
---------------------------------------------------------------------------
create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

comment on table public.user_roles is 'Role assignments. Only changed through public.assign_role / public.revoke_role (admin).';

-- RLS helper. SECURITY DEFINER so policies can check roles without exposing the table.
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

revoke all on function private.has_role(public.app_role) from public;
grant execute on function private.has_role(public.app_role) to anon, authenticated, service_role;

---------------------------------------------------------------------------
-- consents (KVKK). Append-style: revocation sets revoked_at, rows are never edited otherwise.
---------------------------------------------------------------------------
create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  consent_type public.consent_type not null,
  version text not null check (char_length(version) between 1 and 40),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  constraint consents_revoked_after_granted check (revoked_at is null or revoked_at >= granted_at)
);

create index consents_user_idx on public.consents (user_id, consent_type);
create unique index consents_active_unique on public.consents (user_id, consent_type) where revoked_at is null;

---------------------------------------------------------------------------
-- moderation_logs: append-only audit trail (also used for role changes).
---------------------------------------------------------------------------
create table public.moderation_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  entity_type text not null,
  entity_id text not null,
  action text not null,
  from_status text,
  to_status text,
  reason_code text,
  note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index moderation_logs_entity_idx on public.moderation_logs (entity_type, entity_id, created_at desc);

create or replace function private.prevent_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'table %.% is append-only', tg_table_schema, tg_table_name
    using errcode = 'insufficient_privilege';
end;
$$;

create trigger moderation_logs_append_only
before update or delete on public.moderation_logs
for each row execute function private.prevent_mutation();

---------------------------------------------------------------------------
-- Triggers: new auth user → consents from sign-up metadata; new profile → traveler role.
---------------------------------------------------------------------------
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  consents jsonb := new.raw_user_meta_data -> 'consents';
  doc_version text := coalesce(nullif(new.raw_user_meta_data ->> 'consents_version', ''), 'unknown');
  k text;
begin
  if jsonb_typeof(consents) = 'object' then
    for k in select key from jsonb_each(consents) where value = 'true'::jsonb loop
      if k = any (enum_range(null::public.consent_type)::text[]) then
        insert into public.consents (user_id, consent_type, version)
        values (new.id, k::public.consent_type, left(doc_version, 40))
        on conflict do nothing;
      end if;
    end loop;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_auth_user();

create or replace function private.handle_new_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_roles (user_id, role) values (new.id, 'traveler') on conflict do nothing;
  return new;
end;
$$;

create trigger on_profile_created
after insert on public.profiles
for each row execute function private.handle_new_profile();

---------------------------------------------------------------------------
-- RPCs
---------------------------------------------------------------------------
create or replace function public.is_username_available(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    lower(candidate) ~ '^[a-z0-9_.]{3,30}$'
    and lower(candidate) !~ '(^\.|\.$|\.\.)'
    and not private.is_reserved_username(candidate)
    and not exists (select 1 from public.profiles p where p.username = lower(candidate));
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

create or replace function public.assign_role(target_user uuid, new_role public.app_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_role('admin') then
    raise exception 'only admins can assign roles' using errcode = 'insufficient_privilege';
  end if;
  insert into public.user_roles (user_id, role, granted_by)
  values (target_user, new_role, auth.uid())
  on conflict do nothing;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, to_status)
  values (auth.uid(), 'user_role', target_user::text, 'assign_role', new_role::text);
end;
$$;

create or replace function public.revoke_role(target_user uuid, old_role public.app_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_role('admin') then
    raise exception 'only admins can revoke roles' using errcode = 'insufficient_privilege';
  end if;
  if target_user = auth.uid() and old_role = 'admin' then
    raise exception 'admins cannot revoke their own admin role' using errcode = 'check_violation';
  end if;
  delete from public.user_roles where user_id = target_user and role = old_role;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status)
  values (auth.uid(), 'user_role', target_user::text, 'revoke_role', old_role::text);
end;
$$;

create or replace function public.record_consent(kind public.consent_type, doc_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  insert into public.consents (user_id, consent_type, version)
  values (auth.uid(), kind, left(doc_version, 40))
  on conflict do nothing;
end;
$$;

create or replace function public.revoke_consent(kind public.consent_type)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  update public.consents set revoked_at = now()
  where user_id = auth.uid() and consent_type = kind and revoked_at is null;
end;
$$;

revoke all on function public.assign_role(uuid, public.app_role) from public;
revoke all on function public.revoke_role(uuid, public.app_role) from public;
revoke all on function public.record_consent(public.consent_type, text) from public;
revoke all on function public.revoke_consent(public.consent_type) from public;
grant execute on function public.assign_role(uuid, public.app_role) to authenticated;
grant execute on function public.revoke_role(uuid, public.app_role) to authenticated;
grant execute on function public.record_consent(public.consent_type, text) to authenticated;
grant execute on function public.revoke_consent(public.consent_type) to authenticated;

---------------------------------------------------------------------------
-- Privileges (column-level) + Row Level Security
---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.consents enable row level security;
alter table public.moderation_logs enable row level security;

revoke all on public.profiles, public.user_roles, public.consents, public.moderation_logs from anon, authenticated;

-- profiles: everyone may read rows RLS allows; owners insert/update only user-editable columns.
grant select on public.profiles to anon, authenticated;
grant insert (id, username, display_name, bio, avatar_path, languages, travel_styles, interests, locale)
  on public.profiles to authenticated;
grant update (display_name, bio, avatar_path, languages, travel_styles, interests, visibility,
              messaging_policy, stats_visibility, locale)
  on public.profiles to authenticated;

create policy profiles_select_visible on public.profiles
for select to anon, authenticated
using (
  deleted_at is null and (
    visibility = 'public'
    or (visibility = 'members' and (select auth.uid()) is not null)
    or id = (select auth.uid())
  )
);

create policy profiles_insert_own on public.profiles
for insert to authenticated
with check (id = (select auth.uid()));

create policy profiles_update_own on public.profiles
for update to authenticated
using (id = (select auth.uid()) and deleted_at is null)
with check (id = (select auth.uid()));

-- user_roles: read own; admins read all. No direct writes (RPC only).
grant select on public.user_roles to authenticated;
create policy user_roles_select on public.user_roles
for select to authenticated
using (user_id = (select auth.uid()) or (select private.has_role('admin')));

-- consents: read own. Writes via RPC / auth trigger.
grant select on public.consents to authenticated;
create policy consents_select_own on public.consents
for select to authenticated
using (user_id = (select auth.uid()));

-- moderation_logs: moderators/admins read. Writes only from SECURITY DEFINER functions.
grant select on public.moderation_logs to authenticated;
create policy moderation_logs_select_staff on public.moderation_logs
for select to authenticated
using ((select private.has_role('moderator')) or (select private.has_role('admin')));
