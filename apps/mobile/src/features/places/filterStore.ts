import { subcategoryBySlug } from '@gezgin/shared';
import { create } from 'zustand';
import type { MapPlacePoint } from '../map/bridge';

/** The only category whose places carry amenities. */
export const AMENITY_CATEGORY = 'accommodation';

interface FilterState {
  categories: string[];
  subcategories: string[];
  /** Amenity keys a place must all have (accommodation only). */
  amenities: string[];
  toggleAmenity: (key: string) => void;
  toggleCategory: (slug: string) => void;
  toggleSubcategory: (slug: string) => void;
  clearAmenities: () => void;
  /** Turns on what a place needs to be visible (its category, and its subcategory if that category is narrowed). */
  reveal: (category: string, subcategory: string) => void;
  /** "Acil durum ve güvenlik": the 112-related emergency points layer (hospital, fire station …). */
  emergency: boolean;
  /** Emergency kinds to show; empty = all kinds. */
  emergencyKinds: string[];
  toggleEmergency: () => void;
  toggleEmergencyKind: (kind: string) => void;
  clear: () => void;
}

export const usePlaceFilters = create<FilterState>()((set) => ({
  categories: [],
  subcategories: [],
  amenities: [],
  emergency: false,
  emergencyKinds: [],
  toggleEmergency: () => set((s) => ({ emergency: !s.emergency, emergencyKinds: s.emergency ? [] : s.emergencyKinds })),
  toggleEmergencyKind: (kind) =>
    set((s) => ({ emergencyKinds: s.emergencyKinds.includes(kind) ? s.emergencyKinds.filter((k) => k !== kind) : [...s.emergencyKinds, kind] })),
  toggleAmenity: (key) =>
    set((s) => ({ amenities: s.amenities.includes(key) ? s.amenities.filter((x) => x !== key) : [...s.amenities, key] })),
  toggleCategory: (slug) =>
    set((s) => {
      const on = s.categories.includes(slug);
      // Amenity choices belong to accommodation: turning it off clears them.
      const amenities = on && slug === AMENITY_CATEGORY ? [] : s.amenities;
      return { categories: on ? s.categories.filter((c) => c !== slug) : [...s.categories, slug], amenities };
    }),
  toggleSubcategory: (slug) =>
    set((s) => ({
      subcategories: s.subcategories.includes(slug) ? s.subcategories.filter((x) => x !== slug) : [...s.subcategories, slug],
    })),
  clearAmenities: () => set({ amenities: [] }),
  reveal: (category, subcategory) =>
    set((s) => {
      const categories = s.categories.includes(category) ? s.categories : [...s.categories, category];
      const narrowed = s.subcategories.some((x) => subcategoryBySlug(x)?.category === category);
      const subcategories = narrowed && !s.subcategories.includes(subcategory) ? [...s.subcategories, subcategory] : s.subcategories;
      // Amenity choices could still hide it: drop them when the place is an accommodation.
      const amenities = category === AMENITY_CATEGORY ? [] : s.amenities;
      if (categories === s.categories && subcategories === s.subcategories && amenities.length === s.amenities.length) return s;
      return { categories, subcategories, amenities };
    }),
  clear: () => set({ categories: [], subcategories: [], amenities: [], emergency: false, emergencyKinds: [] }),
}));

/**
 * Nothing selected → nothing on the map (owner decision 2026-12-01: places appear only for chosen categories).
 * Categories selected → only those; within a category that has selected subcategories, only those subcategories.
 */
export function applyFilters(
  points: readonly MapPlacePoint[],
  categories: readonly string[],
  subcategories: readonly string[],
  subcategoryCategory: (sub: string) => string | undefined,
): MapPlacePoint[] {
  if (categories.length === 0) return [];
  return filterByCategory(points, categories, subcategories, subcategoryCategory);
}

function filterByCategory(
  points: readonly MapPlacePoint[],
  categories: readonly string[],
  subcategories: readonly string[],
  subcategoryCategory: (sub: string) => string | undefined,
): MapPlacePoint[] {
  if (categories.length === 0) return [...points];
  const narrowed = new Set(subcategories.map(subcategoryCategory).filter((c): c is string => !!c));
  // A place matches when its primary or any extra subcategory passes (several categories per place).
  return points.filter((p) =>
    [p.s, ...(p.x ?? [])].some((sub) => {
      const cat = sub === p.s ? p.c : subcategoryCategory(sub);
      if (!cat || !categories.includes(cat)) return false;
      return !narrowed.has(cat) || subcategories.includes(sub);
    }),
  );
}

/**
 * Accommodation places are kept only if they have every selected amenity; other categories are not affected.
 * While amenity data is loading, nothing is dropped.
 */
export function applyAmenityFilter(
  points: readonly MapPlacePoint[],
  amenities: readonly string[],
  byPlace: ReadonlyMap<string, readonly string[]> | undefined,
): MapPlacePoint[] {
  if (amenities.length === 0 || !byPlace) return [...points];
  return points.filter((p) => {
    // Only places in the accommodation category (as primary or extra) are narrowed by amenities.
    if (p.c !== AMENITY_CATEGORY && !(p.x ?? []).some((sub) => subcategoryBySlug(sub)?.category === AMENITY_CATEGORY)) return true;
    const has = byPlace.get(p.id);
    return !!has && amenities.every((a) => has.includes(a));
  });
}

/**
 * The place whose card is open stays on the map even when the filters hide its category (opened from a list,
 * search, a notification or a chat message). Without this the marker was missing until the filter was switched on.
 */
export function withOpenPlace(visible: readonly MapPlacePoint[], all: readonly MapPlacePoint[], openId: string | null): MapPlacePoint[] {
  if (!openId || visible.some((p) => p.id === openId)) return [...visible];
  const open = all.find((p) => p.id === openId);
  return open ? [...visible, open] : [...visible];
}
