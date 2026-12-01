// Gezgin — region search proxy (Photon / OpenStreetMap).
// Why a proxy: users' search text and IP addresses must not go to a third party directly (KVKK).
// Only signed-in users may call it; results are reduced to the fields the app needs.
// Deploy: bash supabase/scripts/deploy-function.sh geocode

const PHOTON_URL = 'https://photon.komoot.io/api/';
const MAX_QUERY = 100;
const LIMIT = 8;
// OSM place types that make sense as "regions" for travellers.
const PLACE_TAGS = ['place:city', 'place:town', 'place:village', 'place:hamlet', 'place:suburb', 'place:locality',
  'place:island', 'place:region', 'place:province', 'place:state', 'place:county', 'place:country', 'natural:peak',
  'natural:bay', 'natural:beach', 'natural:valley', 'boundary:national_park', 'boundary:protected_area', 'leisure:nature_reserve'];

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

async function isSignedIn(req: Request): Promise<boolean> {
  const auth = req.headers.get('authorization');
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY');
  if (!auth?.startsWith('Bearer ') || !url || !key) return false;
  const res = await fetch(`${url}/auth/v1/user`, { headers: { authorization: auth, apikey: key } });
  if (!res.ok) return false;
  const user = (await res.json()) as { id?: unknown; is_anonymous?: unknown };
  return typeof user.id === 'string' && user.is_anonymous !== true;
}

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, unknown>;
};

const str = (v: unknown) => (typeof v === 'string' && v.length > 0 ? v.slice(0, 120) : null);
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  if (!(await isSignedIn(req))) return json(401, { error: 'unauthorized' });

  let body: { q?: unknown; lng?: unknown; lat?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'invalid_json' });
  }
  const q = typeof body.q === 'string' ? body.q.trim().slice(0, MAX_QUERY) : '';
  if (q.length < 2) return json(200, { results: [] });

  const params = new URLSearchParams({ q, limit: String(LIMIT) });
  for (const tag of PLACE_TAGS) params.append('osm_tag', tag);
  const lng = num(body.lng);
  const lat = num(body.lat);
  if (lng !== null && lat !== null && Math.abs(lng) <= 180 && Math.abs(lat) <= 90) {
    params.set('lon', lng.toFixed(2)); // rounded: Photon only needs a rough bias
    params.set('lat', lat.toFixed(2));
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${PHOTON_URL}?${params}`, {
      headers: { 'user-agent': 'Gezgin/1.0 (region search proxy)' },
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    return json(502, { error: 'upstream_unavailable' });
  }
  if (!upstream.ok) return json(502, { error: 'upstream_error' });

  const data = (await upstream.json()) as { features?: PhotonFeature[] };
  const results = (data.features ?? []).flatMap((f) => {
    const p = f.properties ?? {};
    const [fLng, fLat] = f.geometry?.coordinates ?? [];
    const name = str(p.name);
    if (!name || num(fLng) === null || num(fLat) === null) return [];
    const extent = Array.isArray(p.extent) && p.extent.length === 4 && p.extent.every((n) => num(n) !== null)
      ? (p.extent as [number, number, number, number])
      : null;
    return [{
      name,
      kind: str(p.osm_value),
      context: [str(p.county), str(p.state), str(p.country)].filter((s): s is string => s !== null && s !== name).join(', ') || null,
      lng: fLng as number,
      lat: fLat as number,
      extent, // [west, north, east, south] as Photon returns it
    }];
  });
  return json(200, { results });
});
