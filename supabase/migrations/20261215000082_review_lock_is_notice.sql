-- Another admin's review lock is only a notice now: any admin may still decide (owner request).
create or replace function public.admin_review_submission(
  p_submission_id uuid, p_action text, p_feedback text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.place_submissions;
  new_place uuid;
  next_status public.submission_status;
begin
  if not private.has_role('admin') then
    raise exception 'only admins can review submissions' using errcode = 'insufficient_privilege';
  end if;
  select * into s from public.place_submissions where id = p_submission_id for update;
  if not found or s.status not in ('pending_review', 'in_review') then
    raise exception 'submission is not awaiting review' using errcode = 'check_violation';
  end if;
  if p_action in ('request_changes', 'reject') and char_length(btrim(coalesce(p_feedback, ''))) < 3 then
    raise exception 'feedback is required' using errcode = 'check_violation';
  end if;

  if p_action = 'approve' then
    insert into public.places (subcategory, category, name, description, location, origin, sensitivity, attributes,
                               verification_level, last_verified_at, created_by, extra_subcategories)
    values (s.subcategory, s.subcategory, s.name, s.description, s.location, 'traveler', s.sensitivity, s.attributes,
            'moderator', now(), s.submitter_id, private.clean_extra_subcategories(s.subcategory, s.extra_subcategories))
    returning id into new_place;
    insert into public.place_sources (place_id, kind, name, url, created_by)
    values (new_place, s.source_kind, s.source_name, s.source_url, s.submitter_id);
    update public.place_photos set place_id = new_place, status = 'approved', reviewed_by = auth.uid(), reviewed_at = now()
    where submission_id = s.id and status = 'pending';
    next_status := 'approved';
  elsif p_action = 'request_changes' then
    next_status := 'changes_requested';
  elsif p_action = 'reject' then
    update public.place_photos set status = 'rejected', reject_reason = btrim(p_feedback), reviewed_by = auth.uid(), reviewed_at = now()
    where submission_id = s.id and status = 'pending';
    next_status := 'rejected';
  else
    raise exception 'unknown action %', p_action using errcode = 'check_violation';
  end if;

  update public.place_submissions set
    status = next_status, reviewer_id = auth.uid(), reviewed_at = now(),
    reviewer_feedback = nullif(btrim(coalesce(p_feedback, '')), ''), resulting_place_id = new_place,
    locked_by = null, locked_until = null
  where id = s.id;

  insert into public.moderation_logs (actor_id, entity_type, entity_id, action, from_status, to_status, note, metadata)
  values (auth.uid(), 'place_submission', s.id::text, p_action, s.status::text, next_status::text,
          nullif(btrim(coalesce(p_feedback, '')), ''), jsonb_build_object('place_id', new_place));

  if s.submitter_id is not null then
    perform private.notify(
      s.submitter_id,
      (case next_status when 'approved' then 'submission_approved'
                        when 'rejected' then 'submission_rejected'
                        else 'submission_changes_requested' end)::public.notification_type,
      jsonb_build_object('submission_id', s.id, 'name', s.name, 'place_id', new_place,
                         'feedback', nullif(btrim(coalesce(p_feedback, '')), ''))
    );
  end if;
  return new_place;
end;
$$;
