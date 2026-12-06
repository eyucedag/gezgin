// Gezgin — weather proxy (MET Norway Locationforecast 2.0, CC BY 4.0).
// Why a proxy: MET recommends it so users' IP addresses and positions are not logged by a third party (KVKK),
// and a shared cache keeps total traffic within MET's limits. Only signed-in users may call it.
// Visibility comes from Open-Meteo (CC BY 4.0, no key; MET has none); if it fails the forecast is still served.
// Deploy: bash supabase/scripts/deploy-function.sh weather

const OM_URL = 'https://api.open-meteo.com/v1/forecast';
const MET_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';
// MET requires an identifying User-Agent with a contact link.
const USER_AGENT = 'GezginApp/0.1 (+https://eyucedag.github.io/gezgin/)';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

import { num, slim, visibilityByHour, withVisibility } from './slim.ts';

async function fetchVisibility(lat: string, lng: string): Promise<Map<string, number>> {
  try {
    const r = await fetch(`${OM_URL}?latitude=${lat}&longitude=${lng}&hourly=visibility&timezone=GMT&forecast_days=10`, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(5000),
    });
    return r.ok ? visibilityByHour(await r.json()) : new Map();
  } catch {
    return new Map();
  }
}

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

// Service-role access to the cache table (never exposed to clients).
const db = (path: string, init: RequestInit = {}) =>
  fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: env('SUPABASE_SERVICE_ROLE_KEY'),
      authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`,
      'content-type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  if (!(await isSignedIn(req))) return json(401, { error: 'unauthorized' });
  let body: { lat?: unknown; lng?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'invalid_json' });
  }
  const lat = num(body.lat);
  const lng = num(body.lng);
  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return json(400, { error: 'invalid_coordinates' });
  // ~1 km grid: privacy for the user and a shared cache key (MET allows at most 4 decimals).
  const cell = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const [cLat, cLng] = cell.split(',');

  const cached = await db(`weather_cache?cell=eq.${encodeURIComponent(cell)}&select=payload,last_modified,expires_at,fetched_at`);
  const row = cached.ok ? ((await cached.json()) as { payload: unknown; last_modified: string | null; expires_at: string; fetched_at: string }[])[0] : undefined;
  if (row && new Date(row.expires_at).getTime() > Date.now()) {
    return json(200, { ...(row.payload as object), fetchedAt: row.fetched_at, source: 'MET Norway' });
  }

  let res: Response;
  try {
    res = await fetch(`${MET_URL}?lat=${cLat}&lon=${cLng}`, {
      headers: { 'user-agent': USER_AGENT, ...(row?.last_modified ? { 'if-modified-since': row.last_modified } : {}) },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return row ? json(200, { ...(row.payload as object), fetchedAt: row.fetched_at, stale: true, source: 'MET Norway' }) : json(502, { error: 'upstream_unavailable' });
  }
  const expires = res.headers.get('expires');
  const expiresAt = expires && !Number.isNaN(Date.parse(expires)) ? new Date(expires).toISOString() : new Date(Date.now() + 30 * 60_000).toISOString();
  const now = new Date().toISOString();

  if (res.status === 304 && row) {
    await db(`weather_cache?cell=eq.${encodeURIComponent(cell)}`, { method: 'PATCH', body: JSON.stringify({ expires_at: expiresAt, fetched_at: now }) });
    return json(200, { ...(row.payload as object), fetchedAt: now, source: 'MET Norway' });
  }
  if (!res.ok) {
    return row ? json(200, { ...(row.payload as object), fetchedAt: row.fetched_at, stale: true, source: 'MET Norway' }) : json(502, { error: 'upstream_error' });
  }
  const met = slim(await res.json());
  const payload = { ...met, series: withVisibility(met.series, await fetchVisibility(cLat ?? '', cLng ?? '')) };
  await db('weather_cache', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ cell, payload, last_modified: res.headers.get('last-modified'), expires_at: expiresAt, fetched_at: now }),
  });
  return json(200, { ...payload, fetchedAt: now, source: 'MET Norway' });
});
