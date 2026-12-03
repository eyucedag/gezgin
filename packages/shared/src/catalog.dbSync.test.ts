import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AMENITY_KEYS, ATTRIBUTE_DEFS, CATEGORY_DEFS, OFFICIAL_SOURCE_KINDS, SOURCE_KINDS, SUBCATEGORY_DEFS, attributesFor } from './catalog';
import { placeCreateSchema } from './placeSchemas';

/** The SQL seed is generated from catalog.ts (scripts/gen-catalog-sql.mjs); this guards against drift. */
const dir = join(__dirname, '../../../supabase/migrations');
const sql = readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(join(dir, f), 'utf8'))
  .join('\n');

const seeded = (tag: string): unknown => {
  const marker = `$${tag}$`;
  // The latest migration that re-seeds a block wins.
  const end = sql.lastIndexOf(marker);
  const start = sql.lastIndexOf(marker, end - 1);
  if (start < 0 || end < 0) throw new Error(`seed ${tag} not found`);
  return JSON.parse(sql.slice(start + marker.length, end));
};

describe('catalog ↔ migration seed', () => {
  it('categories match', () => {
    expect(seeded('catalog_categories')).toEqual(
      CATEGORY_DEFS.map((c) => ({ slug: c.slug, icon: c.icon, sort: c.sort, active: c.active, release_phase: c.releasePhase })),
    );
  });
  it('subcategories match', () => {
    expect(seeded('catalog_subcategories')).toEqual(
      SUBCATEGORY_DEFS.map((s) => ({ slug: s.slug, category: s.category, icon: s.icon, sort: s.sort, active: s.active, dedupe_radius_m: s.dedupeRadiusM })),
    );
  });
  it('attribute definitions match', () => {
    expect(seeded('catalog_attributes')).toEqual(
      ATTRIBUTE_DEFS.map((a) => ({
        key: a.key,
        type: a.type,
        options: a.options ?? null,
        categories: a.categories,
        subcategories: a.subcategories,
        official_only_values: a.officialOnlyValues ?? null,
        max_length: a.maxLength ?? null,
        sort: a.sort,
      })),
    );
  });
  it('source kinds and the official list match the SQL', () => {
    const m = sql.match(/create type public\.source_kind as enum \(([^;]+)\);/);
    expect([...(m?.[1] ?? '').matchAll(/'([a-z_]+)'/g)].map((x) => x[1])).toEqual([...SOURCE_KINDS]);
    const off = sql.match(/select kind in \(([^)]+)\);/);
    expect([...(off?.[1] ?? '').matchAll(/'([a-z_]+)'/g)].map((x) => x[1])).toEqual([...OFFICIAL_SOURCE_KINDS]);
  });
});

describe('catalog integrity', () => {
  it('slugs are unique and every subcategory has a known category', () => {
    const slugs = SUBCATEGORY_DEFS.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const cats = new Set<string>(CATEGORY_DEFS.map((c) => c.slug));
    expect(SUBCATEGORY_DEFS.every((s) => cats.has(s.category))).toBe(true);
  });
  it('resolves attributes per subcategory', () => {
    expect(attributesFor('water').map((a) => a.key)).toEqual(['potability']);
    expect(attributesFor('campsite').map((a) => a.key)).toEqual(['fee', 'caravan_suitable', 'vehicle_access', 'internet', 'season', ...AMENITY_KEYS]);
  });
});

describe('placeCreateSchema', () => {
  const base = { name: 'Köy çeşmesi', subcategory: 'water', lng: 29, lat: 41, sourceKind: 'site_visit' } as const;
  it('accepts a minimal place', () => {
    expect(placeCreateSchema.safeParse(base).success).toBe(true);
  });
  it('requires an official source for potable water', () => {
    const bad = placeCreateSchema.safeParse({ ...base, attributes: { potability: 'potable' } });
    expect(bad.success ? null : bad.error.issues[0]?.message).toBe('validation.place.officialSourceRequired');
    expect(placeCreateSchema.safeParse({ ...base, sourceKind: 'municipality', attributes: { potability: 'potable' } }).success).toBe(true);
  });
  it('rejects unknown attributes, inactive subcategories and non-https links', () => {
    expect(placeCreateSchema.safeParse({ ...base, attributes: { fee: 'free' } }).success).toBe(false);
    expect(placeCreateSchema.safeParse({ ...base, subcategory: 'agriculture' }).success).toBe(false);
    expect(placeCreateSchema.safeParse({ ...base, sourceUrl: 'http://x.gov.tr' }).success).toBe(false);
    expect(placeCreateSchema.safeParse({ ...base, sourceUrl: 'https://x.gov.tr/a' }).success).toBe(true);
  });
});
