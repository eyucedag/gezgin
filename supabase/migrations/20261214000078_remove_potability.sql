-- Gezgin — the "potability" attribute (drinkable / not drinkable) is removed (owner decision 2026-12-14): the app
-- no longer says anything about whether water is drinkable. Only the attribute DEFINITION is removed; no place or
-- submission carries the key (checked before this migration: 0 rows), so no place data is deleted.
delete from public.attribute_definitions where key = 'potability';
