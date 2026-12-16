-- Number of geotagged Wikimedia Commons files near a bulk suggestion (open-data popularity signal).
alter table public.place_submissions add column commons_files integer;
comment on column public.place_submissions.commons_files is 'Geotagged Commons files within 200 m (capped at 500); a rough "how often is this place photographed" signal.';
