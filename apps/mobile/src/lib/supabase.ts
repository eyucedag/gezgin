import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import type { Database } from './database.types';
import { env } from './env';
import { secureSessionStorage } from './secureSessionStorage';

export type TypedSupabaseClient = SupabaseClient<Database>;

/**
 * Where Supabase Auth keeps the session (same value as the library default, written out so the app can read the
 * stored session itself when the device is offline; see `features/auth/storedSession.ts`).
 */
export const defaultSessionStorageKey = (url: string) => `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
export const sessionStorageKey = env ? defaultSessionStorageKey(env.supabaseUrl) : '';

export const supabase: TypedSupabaseClient | null = env
  ? createClient<Database>(env.supabaseUrl, env.supabaseKey, {
      auth: {
        storage: secureSessionStorage,
        storageKey: sessionStorageKey,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
      },
    })
  : null;

/** Use inside screens that only render when configuration exists. */
export function requireSupabase(): TypedSupabaseClient {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
}

// Refresh tokens only while the app is in the foreground (saves battery / requests).
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}
