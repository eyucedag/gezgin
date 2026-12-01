import type { Database } from '@gezgin/shared/src/database.types';
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

if (!url || !key || key.startsWith('sb_secret_')) {
  throw new Error('Supabase configuration missing (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY).');
}

/** Browser client. Session is kept in localStorage; all access is governed by RLS. */
export const supabase = createClient<Database>(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce' },
});
