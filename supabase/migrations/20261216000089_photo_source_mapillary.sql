-- Imported photos may also come from Mapillary (CC BY-SA 4.0); source_url then links to the image page.
alter table public.place_photos drop constraint place_photos_source_url_check;
alter table public.place_photos add constraint place_photos_source_url_check
  check (source_url is null or (
    (source_url ~ '^https://commons\.wikimedia\.org/wiki/File:' or source_url ~ '^https://www\.mapillary\.com/app/\?pKey=[0-9]+$')
    and char_length(source_url) <= 600));
comment on column public.place_photos.source_url is 'Commons file page or Mapillary image page of an imported open-licence photo; null for user uploads.';
