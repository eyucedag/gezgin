const R = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in meters. */
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(m: number, locale = 'tr-TR'): string {
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  const km = m / 1000;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: km < 10 ? 1 : 0 }).format(km)} km`;
}

export type Bbox = [number, number, number, number];

/**
 * Expands the visible bounds by 25 % and snaps them to a zoom-dependent grid, so small pans reuse the
 * cached query instead of hitting the server again.
 */
/** Width of an area in kilometres, measured at its middle latitude. */
export function bboxWidthKm([w, s, e, n]: Bbox): number {
  return Math.abs(e - w) * 111.32 * Math.cos((((s + n) / 2) * Math.PI) / 180);
}

export function quantizeBbox([w, s, e, n]: Bbox, zoom: number): Bbox {
  const padX = (e - w) * 0.25;
  const padY = (n - s) * 0.25;
  const step = 360 / 2 ** Math.max(1, Math.min(16, Math.floor(zoom) + 2));
  const down = (v: number) => Math.floor(v / step) * step;
  const up = (v: number) => Math.ceil(v / step) * step;
  const clampLng = (v: number) => Math.max(-180, Math.min(180, v));
  const clampLat = (v: number) => Math.max(-90, Math.min(90, v));
  return [clampLng(down(w - padX)), clampLat(down(s - padY)), clampLng(up(e + padX)), clampLat(up(n + padY))];
}
