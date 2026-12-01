/** Geometry helpers shared by the app and the web admin. */

/** Decodes a hex (E)WKB point — the format PostgREST returns for geography columns. */
export function parseEwkbPoint(hex: string): { lng: number; lat: number } | null {
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length < 42) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  const view = new DataView(bytes.buffer);
  const little = view.getUint8(0) === 1;
  const type = view.getUint32(1, little);
  if ((type & 0xff) !== 1) return null; // not a point
  const offset = 5 + (type & 0x20000000 ? 4 : 0); // optional SRID
  if (bytes.length < offset + 16) return null;
  const lng = view.getFloat64(offset, little);
  const lat = view.getFloat64(offset + 8, little);
  return Number.isFinite(lng) && Number.isFinite(lat) ? { lng, lat } : null;
}

/** Accepts hex EWKB (PostgREST default), GeoJSON or "POINT(lng lat)". */
export function parseLocation(loc: unknown): { lng: number; lat: number } | null {
  if (loc && typeof loc === 'object' && 'coordinates' in loc) {
    const c = (loc as { coordinates: unknown }).coordinates;
    if (Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number') return { lng: c[0], lat: c[1] };
  }
  if (typeof loc === 'string') {
    const m = loc.match(/POINT\(([-\d.]+) ([-\d.]+)\)/);
    if (m) return { lng: Number(m[1]), lat: Number(m[2]) };
    return parseEwkbPoint(loc);
  }
  return null;
}
