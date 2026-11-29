import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import type { Database } from './database.types';
import { env } from './env';
import { secureSessionStorage } from './secureSessionStorage';

export type TypedSupabaseClient = SupabaseClient<Database>;

export const supabase: TypedSupabaseClient | null = env
  ? createClient<Database>(env.supabaseUrl, env.supabaseKey, {
      auth: {
        storage: secureSessionStorage,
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
