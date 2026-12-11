begin;
\ir helpers.psql
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'a@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'b@test.invalid');
insert into public.profiles (id, username, display_name, travel_styles) values
  ('00000000-0000-4000-8000-00000000000a', 'ayse', 'Ayşe', '{tent}'),
  ('00000000-0000-4000-8000-00000000000b', 'bora', 'Bora', '{car}');

-- Old and fresh rows of each kind.
insert into public.notifications (user_id, type, data, created_at) values
  ('00000000-0000-4000-8000-00000000000a', 'new_follower', '{}', now() - interval '91 days'),
  ('00000000-0000-4000-8000-00000000000a', 'new_follower', '{}', now() - interval '89 days');
insert into public.rate_limit_events (user_id, action, created_at) values
  ('00000000-0000-4000-8000-00000000000a', 'x', now() - interval '31 days'),
  ('00000000-0000-4000-8000-00000000000a', 'x', now());
insert into public.push_outbox (user_id, kind, data, sent_at) values
  ('00000000-0000-4000-8000-00000000000a', 'new_follower', '{}', now() - interval '8 days'),
  ('00000000-0000-4000-8000-00000000000a', 'new_follower', '{}', null);
insert into public.location_shares (owner_id, viewer_id, precision_level, expires_at) values
  ('00000000-0000-4000-8000-00000000000a', '00000000-0000-4000-8000-00000000000b', 'exact', now() - interval '31 days');
insert into public.last_locations (owner_id, lng, lat, accuracy_m, updated_at) values
  ('00000000-0000-4000-8000-00000000000a', 29, 41, 10, now() - interval '25 hours'),
  ('00000000-0000-4000-8000-00000000000b', 29, 41, 10, now());
insert into public.feedback_reports (reporter_id, kind, description, status, resolved_at, created_at) values
  ('00000000-0000-4000-8000-00000000000a', 'bug', 'eski ve kapalı bildirim', 'resolved', now() - interval '13 months', now() - interval '14 months'),
  ('00000000-0000-4000-8000-00000000000a', 'bug', 'eski ama açık bildirim', 'open', null, now() - interval '14 months');
insert into public.data_requests (user_id, kind, details, created_at) values
  ('00000000-0000-4000-8000-00000000000a', 'access', 'çok eski başvuru', now() - interval '3 years');

select lives_ok($$ select private.purge_expired_data() $$, 'the purge runs');
select is((select count(*)::int from public.notifications), 1, 'notifications older than 90 days are removed');
select is((select count(*)::int from public.rate_limit_events), 1, 'rate-limit events older than 30 days are removed');
select is((select count(*)::int from public.push_outbox), 1, 'sent pushes older than 7 days are removed, unsent stay');
select is((select count(*)::int from public.location_shares), 0, 'shares ended over 30 days ago are removed');
select is((select count(*)::int from public.last_locations), 1, 'positions not updated for 24 hours are removed');
select is((select count(*)::int from public.feedback_reports where status = 'open'), 1, 'open reports stay however old');
select is((select count(*)::int from public.feedback_reports), 1, 'closed reports older than a year are removed');
select is((select count(*)::int from public.data_requests), 1, 'data requests are not touched');

select * from finish();
