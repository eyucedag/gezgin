/**
 * Category / subcategory / attribute catalog — single source of truth for app and DB.
 * The SQL seed (supabase/migrations/*_categories_places.sql) is generated from this file
 * by scripts/gen-catalog-sql.mjs and checked by catalog.dbSync.test.ts.
 * Labels live in i18n: categories.<slug>, subcategories.<slug>, attributes.<key>.*
 */

export type ReleasePhase = 'v1' | 'v2';

export interface CategoryDef {
  slug: string;
  icon: string; // lucide icon name
  sort: number;
  active: boolean;
  releasePhase: ReleasePhase;
}

export interface SubcategoryDef {
  slug: string;
  category: string;
  icon: string;
  sort: number;
  active: boolean;
  /** Radius used for duplicate detection (Phase 2d). */
  dedupeRadiusM: number;
}

export const CATEGORY_DEFS = [
  { slug: 'accommodation', icon: 'tent', sort: 1, active: true, releasePhase: 'v1' },
  { slug: 'travel_needs', icon: 'droplet', sort: 2, active: true, releasePhase: 'v1' },
  { slug: 'nature', icon: 'mountain-snow', sort: 3, active: true, releasePhase: 'v1' },
  { slug: 'culture', icon: 'landmark', sort: 4, active: true, releasePhase: 'v1' },
  { slug: 'work', icon: 'tractor', sort: 5, active: false, releasePhase: 'v2' },
  // 112-related places (owner decision 2026-12-07): the former separate emergency layer merged into places.
  { slug: 'emergency', icon: 'triangle-alert', sort: 6, active: true, releasePhase: 'v1' },
] as const satisfies readonly CategoryDef[];

export type CategorySlug = (typeof CATEGORY_DEFS)[number]['slug'];

const sub = (slug: string, category: CategorySlug, icon: string, sort: number, dedupeRadiusM: number, active = true): SubcategoryDef => ({
  slug,
  category,
  icon,
  sort,
  active,
  dedupeRadiusM,
});

export const SUBCATEGORY_DEFS: readonly SubcategoryDef[] = [
  sub('campsite', 'accommodation', 'tent', 1, 150),
  sub('caravan_park', 'accommodation', 'caravan', 2, 150),
  sub('wild_camping', 'accommodation', 'tent-tree', 3, 100),
  sub('lodging', 'accommodation', 'bed-double', 4, 80),
  sub('alternative_lodging', 'accommodation', 'house', 5, 80),
  sub('other_accommodation', 'accommodation', 'bed', 6, 80),

  sub('water', 'travel_needs', 'droplet', 1, 30),
  sub('toilet', 'travel_needs', 'toilet', 2, 30),
  sub('shower', 'travel_needs', 'shower-head', 3, 30),
  sub('power', 'travel_needs', 'plug-zap', 4, 30),
  sub('waste', 'travel_needs', 'recycle', 5, 30),
  sub('hygiene', 'travel_needs', 'soap-dispenser-droplet', 6, 30, false),
  sub('internet', 'travel_needs', 'wifi', 7, 50),
  sub('aid_organization', 'travel_needs', 'hand-heart', 8, 80, false),

  sub('hiking_trail', 'nature', 'footprints', 1, 100),
  sub('trekking', 'nature', 'backpack', 2, 100),
  sub('cycling_route', 'nature', 'bike', 3, 100),
  sub('summit', 'nature', 'mountain-snow', 4, 150),
  sub('waterfall', 'nature', 'droplets', 5, 100),
  sub('lake', 'nature', 'waves', 6, 200),
  sub('viewpoint', 'nature', 'binoculars', 7, 80),
  sub('cave', 'nature', 'mountain', 8, 80),
  sub('national_park', 'nature', 'tree-pine', 9, 1000),
  sub('beach', 'nature', 'tree-palm', 10, 200),
  sub('forest_park', 'nature', 'trees', 11, 200),
  // Nature experiences you visit rather than hike: botanical gardens, butterfly houses, arboretums, nature-themed farms (owner decision 2026-12-21).
  sub('nature_experience', 'nature', 'flower-2', 13, 150),
  // Retired 2026-12-21 (owner decision): its places moved to beach / viewpoint / national_park / forest_park.
  // Kept inactive because old place_submissions rows still reference it.
  sub('other_nature', 'nature', 'trees', 12, 80, false),

  sub('historic_building', 'culture', 'castle', 1, 60),
  sub('archaeological_site', 'culture', 'amphora', 2, 150),
  sub('museum', 'culture', 'landmark', 3, 60),
  sub('traditional_settlement', 'culture', 'home', 4, 200),
  sub('local_market', 'culture', 'shopping-basket', 5, 80),
  sub('crafts', 'culture', 'palette', 6, 60),
  sub('workshop_visit', 'culture', 'hammer', 7, 60),
  sub('cultural_site', 'culture', 'theater', 8, 80),
  sub('other_culture', 'culture', 'map-pin', 9, 60),

  sub('shelter', 'emergency', 'warehouse', 1, 80, false),
  sub('phone_signal', 'emergency', 'signal', 2, 100, false),
  sub('safe_stop', 'emergency', 'shield-check', 3, 80, false),
  sub('help_point', 'emergency', 'life-buoy', 4, 60, false),
  sub('fuel', 'travel_needs', 'fuel', 9, 60),
  // Universal-style signs: H, medical cross, pill, shield, flame, civil-defence triangle.
  sub('hospital', 'emergency', 'hospital', 11, 100),
  sub('health_center', 'emergency', 'cross', 12, 60),
  sub('pharmacy', 'emergency', 'pill', 13, 40),
  sub('police', 'emergency', 'shield', 14, 60),
  sub('gendarmerie', 'emergency', 'shield-half', 15, 60),
  sub('fire_station', 'emergency', 'flame', 16, 60),
  sub('afad', 'emergency', 'triangle', 17, 80),

  sub('agriculture', 'work', 'wheat', 1, 100, false),
  sub('livestock', 'work', 'beef', 2, 100, false),
  sub('gardening', 'work', 'sprout', 3, 100, false),
  sub('construction', 'work', 'hard-hat', 4, 100, false),
  sub('crafts_work', 'work', 'scissors', 5, 100, false),
  sub('tourism_work', 'work', 'briefcase', 6, 100, false),
  sub('gastronomy', 'work', 'chef-hat', 7, 100, false),
  sub('other_work', 'work', 'tractor', 8, 100, false),
];

export type AttributeType = 'enum' | 'boolean' | 'text';

/** Amenity attributes of accommodation places (camps, caravan parks, lodging …). */
export const AMENITY_KEYS = [
  'amenity_electricity',
  'amenity_water',
  'amenity_toilet',
  'amenity_shower',
  'amenity_hot_water',
  'amenity_laundry',
  'amenity_kitchen',
  'amenity_dump_station',
] as const;
export type AmenityKey = (typeof AMENITY_KEYS)[number];

export interface AttributeDef {
  key: string;
  type: AttributeType;
  options?: readonly string[];
  /** Applies to every subcategory of these categories… */
  categories: readonly string[];
  /** …and to these individual subcategories. */
  subcategories: readonly string[];
  /** Values that may only be stored when the place has an official source (e.g. "potable"). */
  officialOnlyValues?: readonly string[];
  maxLength?: number;
  sort: number;
}

export const ATTRIBUTE_DEFS: readonly AttributeDef[] = [
  { key: 'fee', type: 'enum', options: ['free', 'low', 'paid', 'unknown'], categories: ['accommodation'], subcategories: ['shower', 'toilet'], sort: 1 },
  { key: 'caravan_suitable', type: 'boolean', categories: ['accommodation'], subcategories: [], sort: 3 },
  { key: 'vehicle_access', type: 'enum', options: ['car', 'four_by_four', 'foot_only', 'unknown'], categories: ['accommodation', 'nature'], subcategories: [], sort: 4 },
  { key: 'internet', type: 'enum', options: ['none', 'weak', 'good', 'unknown'], categories: ['accommodation'], subcategories: [], sort: 5 },
  { key: 'season', type: 'text', categories: ['accommodation', 'nature'], subcategories: [], maxLength: 120, sort: 6 },
  { key: 'opening_hours', type: 'text', categories: ['culture'], subcategories: ['shower', 'toilet', 'pharmacy', 'health_center'], maxLength: 120, sort: 7 },
  { key: 'phone', type: 'text', categories: ['emergency'], subcategories: [], maxLength: 24, sort: 8 },
  // Amenities (owner decision 2026-12-03): yes/no, shown as icons on the card and usable as map filters.
  // "Water" means a tap is there. The app says nothing about drinkability (owner decision 2026-12-14).
  ...AMENITY_KEYS.map((key, i) => ({ key, type: 'boolean' as const, categories: ['accommodation'], subcategories: [], sort: 20 + i })),
];

export const SOURCE_KINDS = [
  'municipality',
  'ministry',
  'national_park',
  'tourism_authority',
  'cultural_institution',
  'public_agency',
  'open_data',
  'business',
  'site_visit',
  'traveler',
] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

/** Sources that count as "official" (shown with the official badge; required for potable water). */
export const OFFICIAL_SOURCE_KINDS: readonly SourceKind[] = [
  'municipality',
  'ministry',
  'national_park',
  'tourism_authority',
  'cultural_institution',
  'public_agency',
];

export const PLACE_SENSITIVITIES = ['public', 'approximate', 'restricted'] as const;

export const activeCategories = () => CATEGORY_DEFS.filter((c) => c.active);
export const subcategoriesOf = (category: string) =>
  SUBCATEGORY_DEFS.filter((s) => s.category === category && s.active).sort((a, b) => a.sort - b.sort);
export const subcategoryBySlug = (slug: string) => SUBCATEGORY_DEFS.find((s) => s.slug === slug);

export const attributesFor = (subcategory: string): AttributeDef[] => attributesForAll([subcategory]);

/** Attributes allowed for a place in several subcategories (primary + extras): the union, in display order. */
export const attributesForAll = (subcategories: readonly string[]): AttributeDef[] => {
  const defs = subcategories.map(subcategoryBySlug).filter((s): s is SubcategoryDef => s !== undefined);
  if (defs.length === 0) return [];
  return ATTRIBUTE_DEFS.filter((a) => defs.some((s) => a.subcategories.includes(s.slug) || a.categories.includes(s.category))).sort(
    (a, b) => a.sort - b.sort,
  );
};

/** Extra subcategories a place may have besides its primary one (the DB enforces the same limit). */
export const EXTRA_SUBCATEGORIES_MAX = 4;
