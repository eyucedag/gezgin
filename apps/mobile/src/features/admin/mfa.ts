import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../auth/authStore';
import { requireSupabase } from '../../lib/supabase';

/**
 * Staff rights (admin, moderator) count on the server only in two-step verified sessions (aal2, migration 0070).
 * The authenticator is set up once on the web admin site; the app asks for the 6-digit code.
 */
export function useSessionAal() {
  const token = useAuthStore((s) => s.session?.access_token);
  return useQuery({
    queryKey: ['aal', token],
    enabled: !!token,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await requireSupabase().auth.mfa.getAuthenticatorAssuranceLevel();
      if (error) throw error;
      return data.currentLevel;
    },
  });
}

/** My verified authenticator (TOTP) factor id, or null when none is set up yet. */
export function useStaffFactor(enabled: boolean) {
  const uid = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['mfa-factor', uid],
    enabled: enabled && !!uid,
    queryFn: async () => {
      const { data, error } = await requireSupabase().auth.mfa.listFactors();
      if (error) throw error;
      return data.totp[0]?.id ?? null;
    },
  });
}

export function useVerifyStaffCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { factorId: string; code: string }) => {
      const sb = requireSupabase();
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: v.factorId, code: v.code });
      if (error) throw error;
      // The session now carries aal2: store it so every query uses the new token.
      const { data } = await sb.auth.getSession();
      if (data.session) useAuthStore.getState().setSession(data.session);
    },
    onSuccess: () => void qc.invalidateQueries(),
  });
}
