-- Gezgin — cleanup (owner approval 2026-12-03): functions no client, Edge Function or other SQL calls.
-- Functions only; no table or row is touched.
--   place_review_list  → replaced by place_review_page (0039)
--   my_push_status     → the app never asks it
--   mod_area_alerts    → the alert screens use area_alerts / area_alerts_for
drop function if exists public.place_review_list(uuid, integer);
drop function if exists public.my_push_status();
drop function if exists public.mod_area_alerts();
