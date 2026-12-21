import type { MapPlacePoint } from '../map/bridge';
import { distanceMeters } from './geo';

export const DAILY_COUNT = 5;
const NEAR_RADIUS_M = 10_000;
const FAR_RADIUS_M = 25_000;
const MAX_PER_SUBCATEGORY = 2;
/** Half-side (degrees) of the area queried around the user; a little over FAR_RADIUS_M. */
export const DAILY_BBOX_DEG = 0.25;

/** Local calendar day, e.g. "2026-12-21": the picks change only when this changes. */
export function localDayKey(now: Date = new Date()): string {
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

/** FNV-1a 32-bit: small, stable and good enough to shuffle (not for security). */
export function hash32(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * A few places near the user for today. The same day key + user always gives the same set
 * (independent of the order the points arrive in); another day gives another set.
 * Prefers variety: at most two places of one subcategory while enough others exist.
 */
export function pickDailyPlaces(
  points: readonly MapPlacePoint[],
  opts: { dayKey: string; userKey: string; location: { lat: number; lng: number }; count?: number },
): MapPlacePoint[] {
  const count = opts.count ?? DAILY_COUNT;
  const withDistance = points.map((p) => ({ p, d: distanceMeters(opts.location, { lat: p.lat, lng: p.lng }) }));
  let pool = withDistance.filter((x) => x.d <= NEAR_RADIUS_M);
  if (pool.length < count) pool = withDistance.filter((x) => x.d <= FAR_RADIUS_M);
  const ranked = pool
    .map((x) => ({ p: x.p, h: hash32(`${opts.dayKey}|${opts.userKey}|${x.p.id}`) }))
    .sort((a, b) => a.h - b.h || (a.p.id < b.p.id ? -1 : 1));

  const picked: MapPlacePoint[] = [];
  const perSub = new Map<string, number>();
  for (const { p } of ranked) {
    if (picked.length >= count) break;
    const n = perSub.get(p.s) ?? 0;
    if (n >= MAX_PER_SUBCATEGORY) continue;
    perSub.set(p.s, n + 1);
    picked.push(p);
  }
  // Too few kinds nearby: fill the rest regardless of subcategory.
  for (const { p } of ranked) {
    if (picked.length >= count) break;
    if (!picked.includes(p)) picked.push(p);
  }
  return picked;
}
