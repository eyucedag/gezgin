// Pure helpers for the road-distance function (tested with node --experimental-strip-types).

export const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export interface Pt {
  lat: number;
  lng: number;
}

export function readPoint(v: unknown): Pt | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const lat = num(o.lat);
  const lng = num(o.lng);
  return lat !== null && lng !== null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** ~100 m grid: the user's exact position never leaves our server. */
export const round = (p: Pt): Pt => ({ lat: Math.round(p.lat * 1000) / 1000, lng: Math.round(p.lng * 1000) / 1000 });

/** Straight-line metres (haversine), used to refuse absurd requests. */
export function haversine(a: Pt, b: Pt): number {
  const R = 6371000;
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const PROFILES = { car: 'driving-car', foot: 'foot-hiking', bike: 'cycling-regular' } as const;
export type Profile = keyof typeof PROFILES;
export const isProfile = (v: unknown): v is Profile => typeof v === 'string' && v in PROFILES;

/** ORS GeoJSON directions → { distanceM, durationS } (null when no route). */
export function slimRoute(json: unknown): { distanceM: number; durationS: number } | null {
  const f = (json as { features?: { properties?: { summary?: { distance?: unknown; duration?: unknown } } }[] })?.features?.[0];
  const d = num(f?.properties?.summary?.distance);
  const s = num(f?.properties?.summary?.duration);
  return d !== null && s !== null ? { distanceM: Math.round(d), durationS: Math.round(s) } : null;
}
