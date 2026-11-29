import { useEffect } from 'react';
import { queryClient } from '../../lib/queryClient';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from './authStore';

/** Restores the stored session and keeps the store in sync with Supabase Auth events. */
export function useAuthBootstrap() {
  useEffect(() => {
    const store = useAuthStore.getState();
    if (!supabase) {
      store.setInitialized();
      return;
    }
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) store.setSession(data.session);
      })
      .finally(() => {
        if (mounted) store.setInitialized();
      });

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const s = useAuthStore.getState();
      s.setSession(session);
      if (event === 'PASSWORD_RECOVERY') s.setRecovery(true);
      if (event === 'SIGNED_OUT') {
        s.setRecovery(false);
        queryClient.clear();
      }
    });
    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);
}
