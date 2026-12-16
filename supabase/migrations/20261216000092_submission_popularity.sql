-- Internet popularity signals for bulk-imported suggestions (open data only: Wikipedia page views, OSM tags).
-- Written by an admin script via the service connection; the admin site only reads and sorts by them.
alter table public.place_submissions
  add column web_views integer,
  add column osm_signals smallint;
comment on column public.place_submissions.web_views is 'Wikipedia page views over the last 12 months (tr+en articles linked from OSM tags / Wikidata).';
comment on column public.place_submissions.osm_signals is 'Number of notable OSM tags (wikidata, wikipedia, website, opening_hours, phone, image, wikimedia_commons).';
