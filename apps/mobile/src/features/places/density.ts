import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import type { MapDensityPoint } from '../map/bridge';
import type { Bbox } from './geo';

/**
 * The map shows a density (heat) layer instead of single places once the screen is at least this many
 * kilometres wide (owner decision, part 8; set to 100 km, then 50 km on 2026-12-22). Measured on the real visible
 * width, so it does not depend on the phone's screen size.
 */
export const DENSITY_MIN_SPAN_KM = 50;

/** Grid cell size in degrees for a zoom level: roughly 4–8 cells across a phone screen width per heat blob. */
export function densityCellDeg(zoom: number): number {
  return 360 / 2 ** (Math.max(0, Math.floor(zoom)) + 6);
}

export interface DensityCell {
  lng: number;
  lat: number;
  subcategory: string;
  n: number;
}

/** Server summary: count of places per grid cell and subcategory (no place ids or names). */
export function usePlacesDensity(bbox: Bbox | null, zoom: number, enabled: boolean) {
  const cell = densityCellDeg(zoom);
  return useQuery({
    queryKey: ['places', 'density', bbox, cell] as const,
    enabled: enabled && bbox !== null,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<DensityCell[]> => {
      if (!bbox) return [];
      const [w, s, e, n] = bbox;
      const { data, error } = await requireSupabase().rpc('places_density', { min_lng: w, min_lat: s, max_lng: e, max_lat: n, cell_deg: cell });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/**
 * Applies the category / subcategory filter (same rules as the map points, primary subcategory) and sums per cell.
 * With no category chosen the zoomed-out map shows every category (owner decision, 2026-12-22).
 */
export function filterDensity(
  cells: readonly DensityCell[],
  categories: readonly string[],
  subcategories: readonly string[],
  subcategoryCategory: (sub: string) => string | undefined,
): MapDensityPoint[] {
  const all = categories.length === 0;
  const narrowed = new Set(subcategories.map(subcategoryCategory).filter((c): c is string => !!c));
  const sums = new Map<string, MapDensityPoint>();
  for (const c of cells) {
    const cat = subcategoryCategory(c.subcategory);
    if (!cat || (!all && !categories.includes(cat))) continue;
    if (narrowed.has(cat) && !subcategories.includes(c.subcategory)) continue;
    const key = `${c.lng},${c.lat}`;
    const cur = sums.get(key);
    if (cur) cur.n += c.n;
    else sums.set(key, { lng: c.lng, lat: c.lat, n: c.n });
  }
  return [...sums.values()];
}
