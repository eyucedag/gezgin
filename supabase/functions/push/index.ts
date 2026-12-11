// Gezgin — `push` Edge Function. Called by the database (pg_net) with {id} of a push_outbox row and the shared
// secret in `x-push-secret`. Checks the user's preferences, writes the text in each phone's app language (Turkish or English) and sends it through the Expo
// Push service to every registered phone of the user. Tokens Expo reports as unregistered are deleted.
// Secrets: PUSH_WEBHOOK_SECRET (same value as Vault `push_webhook_secret`); SUPABASE_URL / SERVICE_ROLE_KEY are built in.
import { localeOf, pathOf, renderMessage, renderNotification, wanted, type Locale } from './render.ts';

const env = (k: string) => Deno.env.get(k) ?? '';
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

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

async function one<T>(path: string): Promise<T | null> {
  const res = await db(path);
  if (!res.ok) throw new Error(`db ${res.status}`);
  const rows = (await res.json()) as T[];
  return rows[0] ?? null;
}

function sameSecret(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

type Outbox = { id: number; user_id: string; kind: string; data: Record<string, unknown>; sent_at: string | null; attempts: number };

async function finish(id: number, attempts: number, error: string | null) {
  await db(`push_outbox?id=eq.${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ sent_at: new Date().toISOString(), attempts: attempts + 1, last_error: error }),
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  if (!sameSecret(req.headers.get('x-push-secret') ?? '', env('PUSH_WEBHOOK_SECRET'))) return json(401, { error: 'unauthorized' });
  let id: number;
  try {
    const body = (await req.json()) as { id?: unknown };
    id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) throw new Error('bad id');
  } catch {
    return json(400, { error: 'bad_request' });
  }

  const row = await one<Outbox>(`push_outbox?id=eq.${id}&select=id,user_id,kind,data,sent_at,attempts`);
  if (!row || row.sent_at) return json(200, { skipped: 'done' });

  const profile = await one<{ push_prefs: unknown; push_show_preview: boolean }>(`profiles?id=eq.${row.user_id}&select=push_prefs,push_show_preview`);
  if (!profile || !wanted(profile.push_prefs, row.kind)) {
    await finish(row.id, row.attempts, 'off');
    return json(200, { skipped: 'preference' });
  }

  const tokensRes = await db(`push_tokens?user_id=eq.${row.user_id}&select=token,locale`);
  const devices = tokensRes.ok ? ((await tokensRes.json()) as { token: string; locale: unknown }[]) : [];
  if (devices.length === 0) {
    await finish(row.id, row.attempts, 'no_tokens');
    return json(200, { skipped: 'tokens' });
  }

  // Each phone gets the text in its own app language.
  let render: (locale: Locale) => { title: string; body: string } | null;
  if (row.kind === 'message') {
    const msg = await one<{ kind: string; body: string; deleted_at: string | null; sender_id: string }>(
      `messages?id=eq.${String(row.data.message_id)}&select=kind,body,deleted_at,sender_id`,
    );
    const sender = msg ? await one<{ display_name: string }>(`profiles?id=eq.${msg.sender_id}&select=display_name`) : null;
    render = (locale) => (msg && sender ? renderMessage(sender.display_name, msg, profile.push_show_preview, locale) : null);
  } else {
    render = (locale) => renderNotification(row.kind, row.data, locale);
  }
  const outgoing = devices.flatMap((d) => {
    const content = render(localeOf(d.locale));
    return content ? [{ to: d.token, ...content }] : [];
  });
  if (outgoing.length === 0) {
    await finish(row.id, row.attempts, 'no_content');
    return json(200, { skipped: 'content' });
  }
  const tokens = outgoing.map((o) => o.to);

  const path = pathOf(row.kind, row.data);
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(outgoing.map((o) => ({ ...o, sound: 'default', data: { path } }))),
  });
  if (!res.ok) {
    await db(`push_outbox?id=eq.${row.id}`, { method: 'PATCH', body: JSON.stringify({ attempts: row.attempts + 1, last_error: `expo ${res.status}` }) });
    return json(502, { error: 'expo' });
  }
  const tickets = ((await res.json()) as { data?: { status: string; details?: { error?: string } }[] }).data ?? [];
  const gone = tokens.filter((_t, i) => tickets[i]?.status === 'error' && tickets[i]?.details?.error === 'DeviceNotRegistered');
  for (const t of gone) await db(`push_tokens?token=eq.${encodeURIComponent(t)}`, { method: 'DELETE' });
  const errors = tickets.filter((t) => t.status === 'error').map((t) => t.details?.error ?? 'error');
  await finish(row.id, row.attempts, errors.length ? errors.join(',') : null);
  return json(200, { sent: tokens.length - errors.length });
});
