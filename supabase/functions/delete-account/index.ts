// Gezgin — `delete-account` Edge Function. The signed-in user deletes their own account from the app
// (Settings → Delete account). Order: files in every bucket under `<user id>/`, the user's place-photo rows,
// then the Auth user (tables cascade or set null). Uses the service role key, which never leaves the server.
// Deploy: bash supabase/scripts/deploy-function.sh delete-account
import { listAll, removeAll } from './storage.ts';

const BUCKETS = ['avatars', 'place-photos', 'post-media', 'post-videos', 'message-photos', 'feedback'];
const env = (k: string) => Deno.env.get(k) ?? '';
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const service = { apikey: env('SUPABASE_SERVICE_ROLE_KEY'), authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`, 'content-type': 'application/json' };

async function currentUser(req: Request): Promise<string | null> {
  const auth = req.headers.get('authorization');
  const apikey = req.headers.get('apikey') || env('SUPABASE_ANON_KEY');
  if (!auth?.startsWith('Bearer ') || !apikey) return null;
  const res = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, { headers: { authorization: auth, apikey } });
  if (!res.ok) return null;
  const user = (await res.json()) as { id?: unknown };
  return typeof user.id === 'string' && /^[0-9a-f-]{36}$/.test(user.id) ? user.id : null;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const uid = await currentUser(req);
  if (!uid) return json(401, { error: 'not_authenticated' });
  let confirm = '';
  try {
    confirm = String(((await req.json()) as { confirm?: unknown }).confirm ?? '');
  } catch {
    return json(400, { error: 'bad_request' });
  }
  if (confirm !== 'DELETE') return json(400, { error: 'confirmation_required' });
  const base = env('SUPABASE_URL');
  try {
    for (const bucket of BUCKETS) {
      const paths = await listAll(base, service, bucket, uid);
      if (paths.length > 0) await removeAll(base, service, bucket, paths);
    }
    const rows = await fetch(`${base}/rest/v1/place_photos?uploader_id=eq.${uid}`, { method: 'DELETE', headers: service });
    if (!rows.ok) return json(500, { error: 'db', status: rows.status });
    const del = await fetch(`${base}/auth/v1/admin/users/${uid}`, { method: 'DELETE', headers: service });
    if (!del.ok) return json(500, { error: 'auth', status: del.status });
  } catch (e) {
    return json(500, { error: 'storage', detail: String(e).slice(0, 200) });
  }
  return json(200, { deleted: true });
});
