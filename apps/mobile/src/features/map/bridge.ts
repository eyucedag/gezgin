import { z } from 'zod';

/**
 * Message protocol between the app and the map page in the WebView.
 * Everything coming FROM the WebView is treated as untrusted and validated.
 */
const lngLat = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);

const bounds = z.tuple([z.number(), z.number(), z.number(), z.number()]); // [west, south, east, north]

export const mapEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ready') }),
  z.object({ type: z.literal('camera'), center: lngLat, zoom: z.number().min(0).max(24), bearing: z.number().min(-360).max(360).optional(), bounds }),
  z.object({ type: z.literal('placePress'), id: z.uuid() }),
  z.object({ type: z.literal('emergencyPress'), id: z.uuid() }),
  z.object({ type: z.literal('baseLayerError'), layer: z.literal('satellite'), status: z.number().int().min(0).max(999) }),
  z.object({ type: z.literal('friendPress'), username: z.string().regex(/^[a-z0-9_.]{1,40}$/) }),
  z.object({ type: z.literal('longPress'), lngLat }),
  // The map page asks the app for an offline package file; the app checks the path against OFFLINE_PATH.
  z.object({ type: z.literal('offlineRequest'), id: z.number().int().positive(), path: z.string().max(200) }),
  z.object({ type: z.literal('error'), code: z.enum(['library', 'style', 'runtime']), message: z.string().max(300) }),
]);
export type MapEvent = z.infer<typeof mapEventSchema>;

export function parseMapEvent(raw: string): MapEvent | null {
  if (raw.length > 10_000) return null;
  try {
    const parsed = mapEventSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** A route drawn on the map: straight line through the stops, numbered stop markers, optional recorded track. */
export interface MapRoute {
  stops: { lng: number; lat: number; label: string; kind: 'start' | 'end' | 'stop' }[];
  /** recorded GPS track (journey), drawn under the planned line */
  track?: [number, number][];
}

/** Someone sharing their location with me (label = their name). */
export interface MapFriend {
  lng: number;
  lat: number;
  label: string;
  /** opens their profile when tapped */
  username: string;
  /** public profile photo (https), drawn as a small round picture instead of the dot */
  avatarUrl: string | null;
}

/** A point of the emergency layer (hospital, police …). */
export interface MapEmergencyPoint {
  id: string;
  kind: string;
  /** One-letter badge, from translation.json (emergencyLayer.letter.<kind>). */
  letter: string;
  lng: number;
  lat: number;
}

export type UserLocation = { lng: number; lat: number; accuracy: number | null };

/** Compact point for the map: id, lng, lat, category (c), subcategory (s), traveler discovery flag (t). */
export interface MapPlacePoint {
  id: string;
  lng: number;
  lat: number;
  c: string;
  s: string;
  t?: boolean;
  /** extra subcategories (filters only; the icon comes from `s`) */
  x?: string[];
}

/** One heat-map cell: centre and number of places (zoomed-out map). */
export interface MapDensityPoint {
  lng: number;
  lat: number;
  n: number;
}

export type MapCommand =
  | { type: 'setRoute'; route: MapRoute | null }
  | { type: 'offlineResponse'; id: number; data: string | null }
  | { type: 'setFriends'; friends: MapFriend[] }
  | { type: 'setEmergency'; points: MapEmergencyPoint[] }
  | { type: 'fitBounds'; bounds: [number, number, number, number]; padding: number }
  | { type: 'flyTo'; center: [number, number]; zoom: number }
  | { type: 'setPlaces'; places: MapPlacePoint[] }
  | { type: 'setDensity'; points: MapDensityPoint[] }
  | { type: 'setBaseMode'; mode: 'standard' | 'satellite' | 'topo' }
  | { type: 'setLongPress'; enabled: boolean }
  | { type: 'zoomBy'; delta: number }
  | { type: 'resetNorth' }
  | { type: 'setPin'; pin: { lng: number; lat: number } | null }
  | { type: 'setUserLocation'; location: UserLocation | null };

/** JavaScript to inject into the page. JSON.stringify output is a valid JS literal; `<` is escaped defensively. */
export function commandToScript(cmd: MapCommand): string {
  const json = JSON.stringify(cmd).replace(/</g, '\\u003c');
  return `window.__gezgin && window.__gezgin.handle(${json}); true;`;
}
