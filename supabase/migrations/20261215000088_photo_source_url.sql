-- Link to the Wikimedia Commons file page, shown next to the photo credit (CC licences ask for a link to the source).
alter table public.place_photos add column source_url text
  check (source_url is null or (source_url ~ '^https://commons\.wikimedia\.org/wiki/File:' and char_length(source_url) <= 600));
comment on column public.place_photos.source_url is 'Commons file page of an imported open-licence photo; null for user uploads.';
