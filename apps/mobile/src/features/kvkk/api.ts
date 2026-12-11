import { DATA_REQUEST_KINDS, LEGAL_DOCS_VERSION, type ConsentType } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { useAuthStore } from '../auth/authStore';
import { requireSupabase } from '../../lib/supabase';

const consentSchema = z.object({
  id: z.string(),
  consent_type: z.string(),
  version: z.string(),
  granted_at: z.string(),
  revoked_at: z.string().nullable(),
});
export type ConsentRow = z.infer<typeof consentSchema>;

const requestSchema = z.object({
  id: z.string(),
  kind: z.enum(DATA_REQUEST_KINDS),
  details: z.string(),
  status: z.enum(['open', 'answered']),
  answer: z.string().nullable(),
  created_at: z.string(),
  due_at: z.string(),
  answered_at: z.string().nullable(),
});
export type DataRequest = z.infer<typeof requestSchema>;

const keys = {
  consents: (uid: string | undefined) => ['kvkk', 'consents', uid] as const,
  requests: (uid: string | undefined) => ['kvkk', 'requests', uid] as const,
};

/** My consent records (newest first); RLS returns only my own rows. */
export function useMyConsents() {
  const uid = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.consents(uid),
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await requireSupabase()
        .from('consents')
        .select('id, consent_type, version, granted_at, revoked_at')
        .order('granted_at', { ascending: false });
      if (error) throw error;
      return z.array(consentSchema).parse(data);
    },
  });
}

/** Records a statement / consent with the current legal text version (e.g. the 18+ statement for older accounts). */
export function useRecordConsent() {
  const qc = useQueryClient();
  const uid = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async (kind: ConsentType) => {
      const { error } = await requireSupabase().rpc('record_consent', { kind, doc_version: LEGAL_DOCS_VERSION });
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.consents(uid) }),
  });
}

/** My KVKK requests (newest first). */
export function useMyDataRequests() {
  const uid = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.requests(uid),
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await requireSupabase()
        .from('data_requests')
        .select('id, kind, details, status, answer, created_at, due_at, answered_at')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return z.array(requestSchema).parse(data);
    },
  });
}

export function useSubmitDataRequest() {
  const qc = useQueryClient();
  const uid = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async (v: { kind: DataRequest['kind']; details: string }) => {
      const { error } = await requireSupabase().rpc('submit_data_request', { p_kind: v.kind, p_details: v.details });
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.requests(uid) }),
  });
}
