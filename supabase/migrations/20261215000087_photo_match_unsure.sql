-- Photos found by coordinate search (not by an explicit Wikidata/Commons tag) may belong to another place.
-- The flag lets admins tell uncertain photos from certain ones. Informational only; no behaviour depends on it.
alter table public.place_photos add column match_unsure boolean not null default false;
comment on column public.place_photos.match_unsure is 'true: photo matched by coordinates and name words only; an admin should verify it.';
