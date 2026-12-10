import type { RouteMode } from '@gezgin/shared';

/** Google Maps limits a shared directions link to a handful of waypoints (mobile: 3 between start and end is safe, up to 9 works on most). */
export const DIRECTIONS_MAX_WAYPOINTS = 9;

type TravelMode = 'walking' | 'bicycling' | 'driving' | 'transit';
const TRAVEL_MODE: Record<RouteMode, TravelMode> = {
  walking: 'walking',
  hiking: 'walking',
  bicycle: 'bicycling',
  motorcycle: 'driving',
  car: 'driving',
  public_transport: 'transit',
  mixed: 'driving',
  caravan: 'driving',
  hitchhiking: 'driving',
  bus: 'transit',
  // Google has no flight or ferry directions; driving includes car ferries.
  plane: 'driving',
  ferry: 'driving',
};

/** One Google Maps travel mode for several travel types: any vehicle → driving, else bicycle, else walking. */
export function travelModeOf(modes: readonly RouteMode[]): TravelMode {
  const all = modes.map((m) => TRAVEL_MODE[m]);
  if (all.includes('driving')) return 'driving';
  if (all.includes('transit')) return 'transit';
  if (all.includes('bicycling')) return 'bicycling';
  return 'walking';
}

const ll = (p: { lat: number; lng: number }) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;

/**
 * Directions link from the device's current location (no origin: Google Maps uses it) to the first stop, then
 * through the others to the last (Google Maps URL scheme; opens the Maps app when installed, otherwise the
 * browser). Null without stops. Extra stops beyond the limit are skipped evenly so the line still follows the route.
 */
export function directionsUrl(stops: readonly { lat: number; lng: number }[], modes: RouteMode | readonly RouteMode[]): string | null {
  const last = stops[stops.length - 1];
  if (!last) return null;
  let via = stops.slice(0, -1);
  if (via.length > DIRECTIONS_MAX_WAYPOINTS) {
    const step = via.length / DIRECTIONS_MAX_WAYPOINTS;
    via = Array.from({ length: DIRECTIONS_MAX_WAYPOINTS }, (_, i) => via[Math.floor(i * step)]).filter((p): p is { lat: number; lng: number } => !!p);
  }
  const q = new URLSearchParams({ api: '1', destination: ll(last), travelmode: travelModeOf(typeof modes === 'string' ? [modes] : modes) });
  if (via.length > 0) q.set('waypoints', via.map(ll).join('|'));
  return `https://www.google.com/maps/dir/?${q.toString()}`;
}
