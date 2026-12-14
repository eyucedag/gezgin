-- Admins may correct the text and marks of a suggestion that still awaits a decision.
-- Location, submitter, source and photos stay as they are.
create or replace function public.admin_update_submission(
  p_submission_id uuid, p_name text, p_subcategory text, p_description text, p_attributes jsonb,
  p_sensitivity public.place_sensitivity, p_extra_subcategories text[] default '{}'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.place_submissions;
begin
  if not private.has_role('admin') then
    raise exception 'admin only' using errcode = '42501';
  end if;
  select * into s from public.place_submissions where id = p_submission_id for update;
  if not found or s.status not in ('pending_review', 'in_review', 'changes_requested') then
    raise exception 'submission not editable' using errcode = 'check_violation';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 120 then
    raise exception 'invalid name' using errcode = 'check_violation';
  end if;
  perform private.validate_place_fields(
    p_subcategory, p_extra_subcategories,
    extensions.st_x(s.location::extensions.geometry), extensions.st_y(s.location::extensions.geometry),
    p_attributes, s.source_kind, s.source_url);
  update public.place_submissions set
    name = btrim(p_name), subcategory = p_subcategory, description = coalesce(btrim(p_description), ''),
    attributes = coalesce(p_attributes, '{}'::jsonb), sensitivity = p_sensitivity,
    extra_subcategories = private.clean_extra_subcategories(p_subcategory, p_extra_subcategories)
  where id = p_submission_id;
  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status, to_status)
  values (auth.uid(), 'place_submission', p_submission_id::text, 'admin_edit', s.status::text, s.status::text);
end;
$$;
revoke all on function public.admin_update_submission(uuid, text, text, text, jsonb, public.place_sensitivity, text[]) from public, anon;
grant execute on function public.admin_update_submission(uuid, text, text, text, jsonb, public.place_sensitivity, text[]) to authenticated;
