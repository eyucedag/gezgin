#!/usr/bin/env node
/**
 * Prints the SQL seed block for the category catalog from packages/shared/src/catalog.ts.
 * Usage: node --experimental-strip-types scripts/gen-catalog-sql.mjs
 * The block is pasted into a migration between the GENERATED CATALOG markers and verified by
 * packages/shared/src/catalog.dbSync.test.ts.
 */
const { CATEGORY_DEFS, SUBCATEGORY_DEFS, ATTRIBUTE_DEFS } = await import('../packages/shared/src/catalog.ts');

const categories = CATEGORY_DEFS.map((c) => ({
  slug: c.slug,
  icon: c.icon,
  sort: c.sort,
  active: c.active,
  release_phase: c.releasePhase,
}));
const subcategories = SUBCATEGORY_DEFS.map((s) => ({
  slug: s.slug,
  category: s.category,
  icon: s.icon,
  sort: s.sort,
  active: s.active,
  dedupe_radius_m: s.dedupeRadiusM,
}));
const attributes = ATTRIBUTE_DEFS.map((a) => ({
  key: a.key,
  type: a.type,
  options: a.options ?? null,
  categories: a.categories,
  subcategories: a.subcategories,
  official_only_values: a.officialOnlyValues ?? null,
  max_length: a.maxLength ?? null,
  sort: a.sort,
}));

const json = (v) => JSON.stringify(v);
const tag = (name) => '$' + name + '$';
const lines = [
  '-- BEGIN GENERATED CATALOG (scripts/gen-catalog-sql.mjs — do not edit by hand)',
  'insert into public.categories (slug, icon, sort, active, release_phase)',
  'select slug, icon, sort, active, release_phase',
  `from jsonb_to_recordset(${tag('catalog_categories')}${json(categories)}${tag('catalog_categories')}::jsonb)`,
  '  as x(slug text, icon text, sort smallint, active boolean, release_phase text);',
  '',
  'insert into public.subcategories (slug, category, icon, sort, active, dedupe_radius_m)',
  'select slug, category, icon, sort, active, dedupe_radius_m',
  `from jsonb_to_recordset(${tag('catalog_subcategories')}${json(subcategories)}${tag('catalog_subcategories')}::jsonb)`,
  '  as x(slug text, category text, icon text, sort smallint, active boolean, dedupe_radius_m integer);',
  '',
  'insert into public.attribute_definitions (key, type, options, categories, subcategories, official_only_values, max_length, sort)',
  'select key, type::public.attribute_type,',
  '       (select array_agg(v) from jsonb_array_elements_text(options) v),',
  "       (select coalesce(array_agg(v), '{}') from jsonb_array_elements_text(categories) v),",
  "       (select coalesce(array_agg(v), '{}') from jsonb_array_elements_text(subcategories) v),",
  '       (select array_agg(v) from jsonb_array_elements_text(official_only_values) v),',
  '       max_length, sort',
  `from jsonb_to_recordset(${tag('catalog_attributes')}${json(attributes)}${tag('catalog_attributes')}::jsonb)`,
  '  as x(key text, type text, options jsonb, categories jsonb, subcategories jsonb, official_only_values jsonb, max_length integer, sort smallint);',
  '-- END GENERATED CATALOG',
];
console.log(lines.join('\n'));
