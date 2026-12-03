// Gezgin — `delete-account` Edge Function. The signed-in user deletes their own account from the app
// (Settings → Delete account). Order: list the user's files and place-photo rows, delete the Auth user
// (tables cascade or set null), then remove the files and rows. Uses the service role key, which never leaves the server.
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
  // 1) Collect what to remove while the user still exists (nothing is deleted yet).
  const files: { bucket: string; paths: string[] }[] = [];
  let photoIds: string[] = [];
  try {
    for (const bucket of BUCKETS) files.push({ bucket, paths: await listAll(base, service, bucket, uid) });
    const rows = await fetch(`${base}/rest/v1/place_photos?uploader_id=eq.${uid}&select=id`, { headers: service });
    if (!rows.ok) return json(500, { error: 'db', status: rows.status });
    photoIds = ((await rows.json()) as { id: string }[]).map((r) => r.id);
  } catch (e) {
    return json(500, { error: 'storage', detail: String(e).slice(0, 200) });
  }
  // 2) The account itself: if this fails, nothing has been removed and the user can try again.
  const del = await fetch(`${base}/auth/v1/admin/users/${uid}`, { method: 'DELETE', headers: service });
  if (!del.ok) return json(500, { error: 'auth', status: del.status });
  // 3) Files and place-photo rows. The account is already gone, so a failure here is reported but the
  //    deletion still counts; leftovers sit under a folder no user owns any more.
  const leftovers: string[] = [];
  for (let i = 0; i < photoIds.length; i += 200) {
    const r = await fetch(`${base}/rest/v1/place_photos?id=in.(${photoIds.slice(i, i + 200).join(',')})`, { method: 'DELETE', headers: service });
    if (!r.ok) leftovers.push('place_photos');
  }
  for (const f of files) {
    try {
      if (f.paths.length > 0) await removeAll(base, service, f.bucket, f.paths);
    } catch {
      leftovers.push(f.bucket);
    }
  }
  if (leftovers.length > 0) console.error('delete-account leftovers', uid, leftovers.join(','));
  return json(200, { deleted: true });
});
