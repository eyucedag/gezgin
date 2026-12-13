// Gezgin — `weather-alerts` Edge Function. Called hourly by pg_cron (migration 0076) with the same Vault secret
// as storage-cleanup. For routes starting within 2 days it reads the (shared, ~1 km) forecast of the first stop and
// asks the database to notify the owner and members once when a threshold in evaluate.ts is crossed.
// Deploy: bash supabase/scripts/deploy-function.sh weather-alerts
import { slim } from './slim.ts';
import { evaluate, type Point } from './evaluate.ts';

const MET_URL = 'https://api.met.no/weatherapi/locationforecast/2.0/compact';
const USER_AGENT = 'GezginApp/0.1 (+https://eyucedag.github.io/gezgin/)';
const env = (k: string) => Deno.env.get(k) ?? '';
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const service = { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`, 'content-type': 'application/json' };
const rest = (path: string, init: RequestInit = {}) => fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, { ...init, headers: { ...service, ...(init.headers ?? {}) } });

async function rpc<T>(name: string, body: unknown): Promise<T> {
  const res = await rest(`rpc/${name}`, { method: 'POST', body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return (await res.json()) as T;
}

/** Forecast series of a ~1 km cell: shared cache first, MET Norway when it has expired. */
async function forecast(lat: number, lng: number): Promise<Point[] | null> {
  const cell = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = await rest(`weather_cache?cell=eq.${encodeURIComponent(cell)}&select=payload,expires_at`);
  const row = cached.ok ? ((await cached.json()) as { payload: { series: Point[] }; expires_at: string }[])[0] : undefined;
  if (row && new Date(row.expires_at).getTime() > Date.now()) return row.payload.series;
  const [cLat, cLng] = cell.split(',');
  try {
    const res = await fetch(`${MET_URL}?lat=${cLat}&lon=${cLng}`, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return row?.payload.series ?? null;
    const payload = slim(await res.json());
    const expires = res.headers.get('expires');
    const expiresAt = expires && !Number.isNaN(Date.parse(expires)) ? new Date(expires).toISOString() : new Date(Date.now() + 30 * 60_000).toISOString();
    await rest('weather_cache', {
      method: 'POST',
      headers: { prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ cell, payload, last_modified: res.headers.get('last-modified'), expires_at: expiresAt, fetched_at: new Date().toISOString() }),
    });
    return payload.series as Point[];
  } catch {
    return row?.payload.series ?? null;
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const secret = req.headers.get('x-cleanup-secret') ?? '';
  try {
    if (!(await rpc<boolean>('check_cleanup_secret', { p_secret: secret }))) return json(403, { error: 'forbidden' });
    const targets = await rpc<{ route_id: string; day: string; lat: number; lng: number }[]>('weather_alert_targets', {});
    let alerts = 0;
    for (const t of targets) {
      const series = await forecast(t.lat, t.lng);
      const kind = series ? evaluate(series, t.day) : null;
      if (kind) alerts += await rpc<number>('record_weather_alert', { p_route: t.route_id, p_day: t.day, p_kind: kind });
    }
    return json(200, { checked: targets.length, notified: alerts });
  } catch (e) {
    return json(500, { error: String(e).slice(0, 200) });
  }
});
