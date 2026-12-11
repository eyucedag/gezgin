import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { useEffect } from 'react';
import { queryClient } from '../../lib/queryClient';
import { supabase } from '../../lib/supabase';
import { clearOfflineCache, restoreOfflineCache, startOfflineCachePersist } from '../app/offlineCache';
import { useAuthStore } from './authStore';
import { readStoredSession } from './storedSession';

/**
 * Restores the stored session and keeps the store in sync with Supabase Auth events.
 *
 * Offline start: the session saved on the device is used right away (with the saved copy of the profile and
 * routes), so the app opens without internet. Supabase refreshes the token on the first request once online;
 * if the server rejects it, Supabase signs out and the store follows.
 */
export function useAuthBootstrap() {
  useEffect(() => {
    const store = useAuthStore.getState();
    if (!supabase) {
      store.setInitialized();
      return;
    }
    const client = supabase;
    let mounted = true;
    const stopPersist = startOfflineCachePersist(queryClient, () => useAuthStore.getState().session?.user.id);

    void (async () => {
      const stored = await readStoredSession();
      if (!mounted) return;
      if (stored) {
        restoreOfflineCache(queryClient, stored.user.id);
        store.setSession(stored);
        store.setInitialized();
      }
      const { data, error } = await client.auth.getSession();
      if (!mounted) return;
      if (data.session) {
        if (!stored || stored.user.id !== data.session.user.id) restoreOfflineCache(queryClient, data.session.user.id);
        store.setSession(data.session);
      } else if (!(error && isAuthRetryableFetchError(error))) {
        // Really signed out (no session, or the server rejected it). Offline errors keep the stored session.
        store.setSession(null);
      }
      store.setInitialized();
    })().catch(() => {
      if (mounted) store.setInitialized();
    });

    const { data } = client.auth.onAuthStateChange((event, session) => {
      // The initial state comes from the bootstrap above: offline, Supabase reports it as "no session".
      if (event === 'INITIAL_SESSION') return;
      const s = useAuthStore.getState();
      s.setSession(session);
      if (event === 'PASSWORD_RECOVERY') s.setRecovery(true);
      if (event === 'SIGNED_OUT') {
        s.setRecovery(false);
        queryClient.clear();
        clearOfflineCache();
      }
    });
    return () => {
      mounted = false;
      stopPersist();
      data.subscription.unsubscribe();
    };
  }, []);
}
