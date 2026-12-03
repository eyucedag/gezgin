-- Gezgin — deleting an account removes the person's data everywhere (owner decision 2026-12-03).
-- Until now these stayed without a name: messages sent to others, pending/old place suggestions,
-- place / content / feedback reports, notifications to others that carry the username, and the admin
-- notifications about the person's suggestions and reports. Only approved places on the map stay
-- (community data, `created_by` becomes null as before).
-- Runs before the auth user is removed, whichever way it is removed (delete-account function, dashboard).
-- Files (photos, screenshots) are removed by the delete-account function as before.

create or replace function private.purge_user_data()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := old.id;
  uname text;
begin
  select username into uname from public.profiles where id = uid;

  -- Admin notifications pointing at the person's suggestions and reports (before those rows go).
  delete from public.notifications n
  where (n.data ->> 'submission_id') in (select s.id::text from public.place_submissions s where s.submitter_id = uid)
     or (n.data ->> 'report_id') in (select r.id::text from public.place_reports r where r.reporter_id = uid)
     or (n.data ->> 'feedback_id') in (select f.id::text from public.feedback_reports f where f.reporter_id = uid);
  -- Notifications to others naming the person ("… seni takip etti", mentions, comments, shares).
  if uname is not null then
    delete from public.notifications n where n.user_id <> uid and n.data ->> 'username' = uname;
  end if;

  delete from public.messages where sender_id = uid;
  delete from public.place_submissions where submitter_id = uid; -- its photos go with it (cascade)
  delete from public.place_photos where uploader_id = uid;
  delete from public.place_reports where reporter_id = uid;
  delete from public.content_reports where reporter_id = uid;
  delete from public.feedback_reports where reporter_id = uid;
  return old;
end;
$$;
revoke all on function private.purge_user_data() from public, anon, authenticated;

drop trigger if exists on_auth_user_deleted on auth.users;
create trigger on_auth_user_deleted before delete on auth.users
for each row execute function private.purge_user_data();
