/** Verification requests ("doğrulanmış gezgin"). */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise } from './common';

export interface VerificationStats {
  account_days?: number;
  approved_places?: number;
  reviews?: number;
  min_days?: number;
  min_places?: number;
  min_reviews?: number;
}
export interface VerificationRow {
  id: string;
  user_id: string;
  username: string;
  display_name: string;
  status: 'pending' | 'approved' | 'rejected';
  note: string | null;
  stats_then: VerificationStats;
  stats_now: VerificationStats;
  reviewer_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export function useVerificationRequests(status: 'pending' | 'approved' | 'rejected' | 'all') {
  return useQuery({
    queryKey: ['verifications', status],
    refetchInterval: 60_000,
    queryFn: async (): Promise<VerificationRow[]> => {
      const { data, error } = await supabase.rpc('mod_verification_requests', { p_status: status });
      if (error) raise(error);
      return (data ?? []) as VerificationRow[];
    },
  });
}

export function useReviewVerification() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (v: { id: string; approve: boolean; note: string }) => {
      const { error } = await supabase.rpc('mod_review_verification', { p_id: v.id, p_approve: v.approve, p_note: v.note });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['verifications'] }),
  });
}
