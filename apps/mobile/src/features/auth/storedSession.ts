import type { Session } from '@supabase/supabase-js';
import { z } from 'zod';
import { secureSessionStorage } from '../../lib/secureSessionStorage';
import { sessionStorageKey } from '../../lib/supabase';

const storedSessionSchema = z.looseObject({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  user: z.looseObject({ id: z.string().min(1) }),
});

/**
 * The session saved on this device, read directly from storage without contacting the server.
 * Supabase's own `getSession()` tries to refresh an expired access token first and, offline, reports no session
 * (after ~25 s of retries) although the saved session is still valid. Returns null when nothing usable is stored.
 */
export async function readStoredSession(): Promise<Session | null> {
  if (!sessionStorageKey) return null;
  try {
    const raw = await secureSessionStorage.getItem(sessionStorageKey);
    if (!raw) return null;
    const parsed = storedSessionSchema.safeParse(JSON.parse(raw));
    // Shape checked above; the remaining fields are Supabase's own and passed through unchanged.
    return parsed.success ? (parsed.data as unknown as Session) : null;
  } catch {
    return null;
  }
}
