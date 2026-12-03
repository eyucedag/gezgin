-- Gezgin — guests see map icons only (owner decision 2026-12-03): found in testing that `anon` could still read
-- the places / place_photos / place_sources tables directly (names, descriptions, photos). Those reads now need
-- an account. The catalog tables (categories, subcategories, attribute_definitions) stay public.
-- Only removes rights; no data changes.
revoke select on public.places, public.place_photos, public.place_sources from anon;
