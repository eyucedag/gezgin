import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { create } from 'zustand';

/** Photon (komoot, OpenStreetMap data): free, no key. Called from the phone (Supabase servers are blocked). */
const PHOTON_URL = 'https://photon.komoot.io/api/';
/** Türkiye bounding box (minLon, minLat, maxLon, maxLat). */
export const TURKEY_BBOX = '25.6,35.8,44.9,42.2';

const featureSchema = z.object({
  geometry: z.object({ coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]) }),
  properties: z.object({
    osm_id: z.number().optional(),
    osm_type: z.string().optional(),
    osm_key: z.string().optional(),
    osm_value: z.string().optional(),
    type: z.string().optional(),
    name: z.string().optional(),
    street: z.string().optional(),
    district: z.string().optional(),
    city: z.string().optional(),
    county: z.string().optional(),
    state: z.string().optional(),
    countrycode: z.string().optional(),
  }),
});
const responseSchema = z.object({ features: z.array(z.unknown()) });

export interface GeoHit {
  id: string;
  name: string;
  /** "Kaş, Antalya" style context */
  area: string;
  kind: string;
  lng: number;
  lat: number;
  zoom: number;
}

const zoomFor = (type: string | undefined) =>
  type === 'state' ? 8 : type === 'county' || type === 'city' ? 11 : type === 'district' || type === 'locality' ? 13 : 15;

export function parsePhoton(json: unknown): GeoHit[] {
  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) return [];
  const out: GeoHit[] = [];
  const seen = new Set<string>();
  for (const raw of parsed.data.features) {
    const f = featureSchema.safeParse(raw);
    if (!f.success) continue;
    const p = f.data.properties;
    if (!p.name || (p.countrycode && p.countrycode.toUpperCase() !== 'TR')) continue;
    const [lng, lat] = f.data.geometry.coordinates;
    const id = `${p.osm_type ?? ''}${p.osm_id ?? `${lng},${lat}`}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const area = [p.district, p.city ?? p.county, p.state].filter((v, i, a) => v && v !== p.name && a.indexOf(v) === i).join(', ');
    out.push({ id, name: p.name, area, kind: p.osm_value ?? p.type ?? '', lng, lat, zoom: zoomFor(p.type) });
  }
  return out;
}

export class GeoSearchError extends Error {
  constructor(public status: number) {
    super(`photon ${status}`);
  }
}

export function useGeoSearch(query: string) {
  return useQuery({
    queryKey: ['geocode', query],
    enabled: query.length >= 2,
    staleTime: 10 * 60_000,
    queryFn: async ({ signal }) => {
      const url = `${PHOTON_URL}?q=${encodeURIComponent(query)}&limit=10&bbox=${TURKEY_BBOX}`;
      // Photon rejects anonymous/default client user agents (Android's "okhttp/…"): identify the app.
      const res = await fetch(url, { signal, headers: { Accept: 'application/json', 'User-Agent': 'Gezgin/1.0 (travel map app)' } });
      if (!res.ok) throw new GeoSearchError(res.status);
      return parsePhoton(await res.json());
    },
  });
}

/** A searched location shown as a temporary pin on the map, with an "add to map" card. */
export interface SearchPin {
  name: string;
  area: string;
  lng: number;
  lat: number;
}
export const useSearchPin = create<{ pin: SearchPin | null; setPin: (p: SearchPin | null) => void }>()((set) => ({
  pin: null,
  setPin: (pin) => set({ pin }),
}));

/**
 * Follow a Google Maps short share link (maps.app.goo.gl) to its full URL.
 * In some regions Google answers with a consent page; its `continue` parameter holds the real URL.
 */
export async function resolveShortMapsLink(link: string): Promise<string | null> {
  try {
    const res = await fetch(link.trim(), { method: 'GET', redirect: 'follow' });
    const final = res.url || null;
    if (!final) return null;
    const u = new URL(final);
    if (u.hostname.startsWith('consent.')) return u.searchParams.get('continue');
    return final;
  } catch {
    return null;
  }
}
