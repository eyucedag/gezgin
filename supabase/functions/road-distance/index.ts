// Gezgin — road distance/duration proxy (OpenRouteService, © openrouteservice.org / OpenStreetMap contributors).
// Why a proxy: the API key stays on the server (function secret ORS_API_KEY), and the user's position is
// rounded (~100 m) before it reaches the third party. Only signed-in users may call it.
// Deploy: bash supabase/scripts/deploy-function.sh road-distance

import { PROFILES, haversine, isProfile, readPoint, round, slimRoute } from './parse.ts';

const ORS_URL = 'https://api.openrouteservice.org/v2/directions';
/** ORS limit for a single route is 6000 km; Türkiye fits in ~2000. */
const MAX_STRAIGHT_M = 2_000_000;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const env = (k: string) => Deno.env.get(k) ?? '';

async function isSignedIn(req: Request): Promise<boolean> {
  const auth = req.headers.get('authorization');
  const apikey = req.headers.get('apikey') || env('SUPABASE_ANON_KEY');
  if (!auth?.startsWith('Bearer ') || !apikey) return false;
  const res = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, { headers: { authorization: auth, apikey } });
  if (!res.ok) return false;
  const user = (await res.json()) as { id?: unknown };
  return typeof user.id === 'string';
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  if (!(await isSignedIn(req))) return json(401, { error: 'unauthorized' });
  const key = env('ORS_API_KEY');
  if (!key) return json(503, { error: 'not_configured' });
  let body: { from?: unknown; to?: unknown; profile?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'invalid_json' });
  }
  const from = readPoint(body.from);
  const to = readPoint(body.to);
  const profile = isProfile(body.profile) ? body.profile : 'car';
  if (!from || !to) return json(400, { error: 'invalid_coordinates' });
  if (haversine(from, to) > MAX_STRAIGHT_M) return json(400, { error: 'too_far' });
  const a = round(from);
  let res: Response;
  try {
    res = await fetch(`${ORS_URL}/${PROFILES[profile]}?start=${a.lng},${a.lat}&end=${to.lng},${to.lat}`, {
      headers: { authorization: key, accept: 'application/geo+json' },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return json(502, { error: 'upstream_unavailable' });
  }
  if (res.status === 404) return json(200, { route: null });
  if (res.status === 429) return json(429, { error: 'quota' });
  if (!res.ok) return json(502, { error: 'upstream_error', status: res.status });
  return json(200, { route: slimRoute(await res.json()), profile, source: 'openrouteservice' });
});
