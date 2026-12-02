/**
 * Which map tiles an offline route package needs. OpenFreeMap terms (read 2026-12-01): at most 3,000 tiles and
 * 50 MB per download, ≤ 4 parallel requests, an app-specific User-Agent.
 */
export const OFFLINE_LIMITS = { maxTiles: 3000, maxBytes: 50 * 1024 * 1024, parallel: 4, bufferKm: 2, minZoom: 6, maxZoom: 14, lowestMaxZoom: 11 } as const;

export interface LngLat {
  lng: number;
  lat: number;
}

const lon2x = (lng: number, z: number) => Math.floor(((lng + 180) / 360) * 2 ** z);
const lat2y = (lat: number, z: number) => {
  const r = (Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
};

/** Points every ~500 m along the straight legs (plus the stops themselves). */
export function samplePath(stops: LngLat[], stepKm = 0.5): LngLat[] {
  if (stops.length === 1) return [...stops];
  const out: LngLat[] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i] as LngLat;
    const b = stops[i + 1] as LngLat;
    const dKm = Math.hypot((b.lng - a.lng) * 111 * Math.cos((a.lat * Math.PI) / 180), (b.lat - a.lat) * 111);
    const n = Math.max(1, Math.ceil(dKm / stepKm));
    for (let k = 0; k <= n; k++) out.push({ lng: a.lng + ((b.lng - a.lng) * k) / n, lat: a.lat + ((b.lat - a.lat) * k) / n });
  }
  return out;
}

/** Tile keys "z/x/y" covering a buffer around the route for zooms minZoom..maxZoom. */
export function corridorTiles(stops: LngLat[], maxZoom: number, bufferKm: number = OFFLINE_LIMITS.bufferKm, minZoom: number = OFFLINE_LIMITS.minZoom): string[] {
  const keys = new Set<string>();
  for (const p of samplePath(stops)) {
    const dLat = bufferKm / 111;
    const dLng = bufferKm / (111 * Math.max(0.1, Math.cos((p.lat * Math.PI) / 180)));
    for (let z = minZoom; z <= maxZoom; z++) {
      const x0 = lon2x(p.lng - dLng, z);
      const x1 = lon2x(p.lng + dLng, z);
      const y0 = lat2y(p.lat + dLat, z);
      const y1 = lat2y(p.lat - dLat, z);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) keys.add(`${z}/${x}/${y}`);
    }
  }
  return [...keys];
}

/** Picks the most detailed max zoom whose tile count fits the limit; null when even the lowest does not fit. */
export function planTiles(stops: LngLat[]): { maxZoom: number; tiles: string[] } | null {
  for (let z: number = OFFLINE_LIMITS.maxZoom; z >= OFFLINE_LIMITS.lowestMaxZoom; z--) {
    const tiles = corridorTiles(stops, z);
    if (tiles.length <= OFFLINE_LIMITS.maxTiles) return { maxZoom: z, tiles };
  }
  return null;
}

/** Only these files may be read by the map page (it asks for them by path; anything else is refused). */
export const OFFLINE_PATH = /^(style\.json|sprite\/ofm(@2x)?\.(json|png)|glyphs\/Noto Sans (Regular|Italic|Bold)\/\d{1,5}-\d{1,5}\.pbf|tiles\/\d{1,2}\/\d{1,6}\/\d{1,6}\.pbf)$/;
