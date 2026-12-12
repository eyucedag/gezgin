-- Re-consent when a legal text changes (owner decision 2026-12-11). Each text has its own version (packages/shared
-- LEGAL_VERSIONS). A newer acceptance does not edit the old row: the old one gets `replaced_at`, a new row is added,
-- so the history of which version was accepted when is kept. No data is removed.

alter table public.consents
  add column replaced_at timestamptz,
  add constraint consents_replaced_after_granted check (replaced_at is null or replaced_at >= granted_at);

-- "Active" now means neither withdrawn nor replaced by a newer version.
drop index public.consents_active_unique;
create unique index consents_active_unique on public.consents (user_id, consent_type)
  where revoked_at is null and replaced_at is null;

-- Same as migration 0002 but only for the current (not replaced) row.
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
  where user_id = auth.uid() and consent_type = kind and revoked_at is null and replaced_at is null;
end;
$$;

-- Accepts (or, for the privacy notice, acknowledges) new versions of the legal texts: {"terms": "2027-01", ...}.
create or replace function public.accept_legal_updates(p_versions jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  k text;
  v text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = 'insufficient_privilege';
  end if;
  if jsonb_typeof(p_versions) <> 'object' then
    raise exception 'versions must be an object' using errcode = '22023';
  end if;
  for k, v in select key, value #>> '{}' from jsonb_each(p_versions) loop
    if k not in ('terms', 'privacy_notice', 'cross_border_transfer') then
      raise exception 'unsupported document: %', k using errcode = '22023';
    end if;
    if v is null or char_length(v) not between 1 and 40 then
      raise exception 'invalid version' using errcode = '22023';
    end if;
    -- Already accepted this version: nothing to do.
    continue when exists (
      select 1 from public.consents c
      where c.user_id = auth.uid() and c.consent_type = k::public.consent_type and c.version = v
        and c.revoked_at is null and c.replaced_at is null
    );
    update public.consents set replaced_at = now()
    where user_id = auth.uid() and consent_type = k::public.consent_type and revoked_at is null and replaced_at is null;
    insert into public.consents (user_id, consent_type, version) values (auth.uid(), k::public.consent_type, v);
  end loop;
end;
$$;
revoke all on function public.accept_legal_updates(jsonb) from public, anon;
grant execute on function public.accept_legal_updates(jsonb) to authenticated;

-- Same as migration 0002, plus a version per text (`consents_versions`), falling back to the single version.
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  consents jsonb := new.raw_user_meta_data -> 'consents';
  versions jsonb := new.raw_user_meta_data -> 'consents_versions';
  doc_version text := coalesce(nullif(new.raw_user_meta_data ->> 'consents_version', ''), 'unknown');
  k text;
begin
  if jsonb_typeof(consents) = 'object' then
    for k in select key from jsonb_each(consents) where value = 'true'::jsonb loop
      if k = any (enum_range(null::public.consent_type)::text[]) then
        insert into public.consents (user_id, consent_type, version)
        values (
          new.id,
          k::public.consent_type,
          left(coalesce(case when jsonb_typeof(versions) = 'object' then nullif(versions ->> k, '') end, doc_version), 40)
        )
        on conflict do nothing;
      end if;
    end loop;
  end if;
  return new;
end;
$$;
