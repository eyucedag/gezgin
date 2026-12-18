// Gezgin — `storage-cleanup` Edge Function. Called once a day by pg_cron (migration 0037) with a secret that
// lives only in Vault; the function asks the database to compare it. Deletes message photos that were uploaded
// but never attached to a message (failed sends) and are older than a day, and feedback screenshots whose report
// is gone (purged by the retention job, migration 0069, or never saved), and place-photo files whose row is gone
// (deleted bulk records, removed photos; migration 0095).
// Deploy: bash supabase/scripts/deploy-function.sh storage-cleanup
import { removeAll } from './storage.ts';

const env = (k: string) => Deno.env.get(k) ?? '';
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const service = { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`, 'content-type': 'application/json' };

async function rpc<T>(name: string, body: unknown): Promise<T> {
  const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/${name}`, { method: 'POST', headers: service, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return (await res.json()) as T;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const secret = req.headers.get('x-cleanup-secret') ?? '';
  try {
    if (!(await rpc<boolean>('check_cleanup_secret', { p_secret: secret }))) return json(403, { error: 'forbidden' });
    const names = await rpc<string[]>('orphan_message_photos', { p_limit: 1000 });
    if (names.length > 0) await removeAll(env('SUPABASE_URL'), service, 'message-photos', names);
    const shots = await rpc<string[]>('orphan_feedback_screenshots', { p_limit: 1000 });
    if (shots.length > 0) await removeAll(env('SUPABASE_URL'), service, 'feedback', shots);
    const photos = await rpc<string[]>('orphan_place_photos', { p_limit: 1000 });
    if (photos.length > 0) await removeAll(env('SUPABASE_URL'), service, 'place-photos', photos);
    return json(200, { removed: names.length, feedback: shots.length, placePhotos: photos.length });
  } catch (e) {
    return json(500, { error: String(e).slice(0, 200) });
  }
});
