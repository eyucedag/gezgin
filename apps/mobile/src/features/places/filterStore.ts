import { create } from 'zustand';
import type { MapPlacePoint } from '../map/bridge';

interface FilterState {
  categories: string[];
  subcategories: string[];
  toggleCategory: (slug: string) => void;
  toggleSubcategory: (slug: string) => void;
  clear: () => void;
}

export const usePlaceFilters = create<FilterState>()((set) => ({
  categories: [],
  subcategories: [],
  toggleCategory: (slug) =>
    set((s) => {
      const on = s.categories.includes(slug);
      return { categories: on ? s.categories.filter((c) => c !== slug) : [...s.categories, slug] };
    }),
  toggleSubcategory: (slug) =>
    set((s) => ({
      subcategories: s.subcategories.includes(slug) ? s.subcategories.filter((x) => x !== slug) : [...s.subcategories, slug],
    })),
  clear: () => set({ categories: [], subcategories: [] }),
}));

/**
 * No category selected → everything. Otherwise only selected categories; within a category that has
 * selected subcategories, only those subcategories.
 */
export function applyFilters(
  points: readonly MapPlacePoint[],
  categories: readonly string[],
  subcategories: readonly string[],
  subcategoryCategory: (sub: string) => string | undefined,
): MapPlacePoint[] {
  if (categories.length === 0) return [...points];
  const narrowed = new Set(subcategories.map(subcategoryCategory).filter((c): c is string => !!c));
  return points.filter((p) => {
    if (!categories.includes(p.c)) return false;
    if (!narrowed.has(p.c)) return true;
    return subcategories.includes(p.s);
  });
}
