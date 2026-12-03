// Gezgin — `emergency-import` Edge Function. An admin starts it from the app, one group at a time
// (hospital, health_center, pharmacy, police, fire_station, afad). It asks OpenStreetMap's Overpass API for
// those points in Turkey and upserts them (data © OpenStreetMap contributors, ODbL; attribution in the app).
// Points a moderator edited are never overwritten (see import_emergency_points).
// Deploy: bash supabase/scripts/deploy-function.sh emergency-import
import { overpassQuery, QUERIES, toRows } from './parse.ts';

const OVERPASS = 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'GezginApp/0.1 (+https://eyucedag.github.io/gezgin/)';
const env = (k: string) => Deno.env.get(k) ?? '';
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const service = { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`, 'content-type': 'application/json' };

async function isAdmin(req: Request): Promise<boolean> {
  const auth = req.headers.get('authorization');
  const apikey = req.headers.get('apikey') || env('SUPABASE_ANON_KEY');
  if (!auth?.startsWith('Bearer ') || !apikey) return false;
  const res = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, { headers: { authorization: auth, apikey } });
  if (!res.ok) return false;
  const user = (await res.json()) as { id?: unknown };
  if (typeof user.id !== 'string' || !/^[0-9a-f-]{36}$/.test(user.id)) return false;
  const roles = await fetch(`${env('SUPABASE_URL')}/rest/v1/user_roles?user_id=eq.${user.id}&role=eq.admin&select=role`, { headers: service });
  return roles.ok && ((await roles.json()) as unknown[]).length > 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  if (!(await isAdmin(req))) return json(403, { error: 'admins_only' });
  let group = '';
  try {
    group = String(((await req.json()) as { group?: unknown }).group ?? '');
  } catch {
    return json(400, { error: 'bad_request' });
  }
  if (!QUERIES[group]) return json(400, { error: 'unknown_group' });

  const res = await fetch(OVERPASS, {
    method: 'POST',
    headers: { 'user-agent': USER_AGENT, 'content-type': 'application/x-www-form-urlencoded' },
    body: `data=${encodeURIComponent(overpassQuery(group))}`,
  });
  if (!res.ok) return json(502, { error: 'overpass', status: res.status });
  const data = (await res.json()) as { elements?: [] };
  const rows = toRows(group, data.elements ?? []);

  let saved = 0;
  for (let i = 0; i < rows.length; i += 2000) {
    const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/import_emergency_points`, {
      method: 'POST',
      headers: service,
      body: JSON.stringify({ p_rows: rows.slice(i, i + 2000) }),
    });
    if (!r.ok) return json(500, { error: 'db', status: r.status, saved });
    saved += Number(await r.json()) || 0;
  }
  return json(200, { group, found: rows.length, saved });
});
