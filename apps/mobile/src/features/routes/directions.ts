import type { RouteMode } from '@gezgin/shared';

/** Google Maps limits a shared directions link to a handful of waypoints (mobile: 3 between start and end is safe, up to 9 works on most). */
export const DIRECTIONS_MAX_WAYPOINTS = 9;

const TRAVEL_MODE: Record<RouteMode, 'walking' | 'bicycling' | 'driving' | 'transit'> = {
  walking: 'walking',
  hiking: 'walking',
  bicycle: 'bicycling',
  motorcycle: 'driving',
  car: 'driving',
  public_transport: 'transit',
  mixed: 'driving',
};

const ll = (p: { lat: number; lng: number }) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;

/**
 * Directions link through the route's stops (Google Maps URL scheme; opens the Maps app when installed,
 * otherwise the browser — on iPhone too). Null with fewer than two stops. Extra stops beyond the limit are
 * skipped evenly so the line still follows the route.
 */
export function directionsUrl(stops: readonly { lat: number; lng: number }[], mode: RouteMode): string | null {
  if (stops.length < 2) return null;
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (!first || !last) return null;
  let middle = stops.slice(1, -1);
  if (middle.length > DIRECTIONS_MAX_WAYPOINTS) {
    const step = middle.length / DIRECTIONS_MAX_WAYPOINTS;
    middle = Array.from({ length: DIRECTIONS_MAX_WAYPOINTS }, (_, i) => middle[Math.floor(i * step)]).filter((p): p is { lat: number; lng: number } => !!p);
  }
  const q = new URLSearchParams({ api: '1', origin: ll(first), destination: ll(last), travelmode: TRAVEL_MODE[mode] });
  if (middle.length > 0) q.set('waypoints', middle.map(ll).join('|'));
  return `https://www.google.com/maps/dir/?${q.toString()}`;
}
