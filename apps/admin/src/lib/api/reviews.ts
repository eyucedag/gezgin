/** Place reviews (hide / publish). */
import type { Database } from '@gezgin/shared/src/database.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise } from './common';

export type AdminReviewRow = Database['public']['Functions']['admin_reviews']['Returns'][number];

export function useAdminReviews(status: 'published' | 'hidden' | 'all', query: string) {
  return useQuery({
    queryKey: ['reviews', status, query],
    queryFn: async (): Promise<AdminReviewRow[]> => {
      const { data, error } = await supabase.rpc('admin_reviews', { p_status: status, p_query: query });
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export function useSetReviewStatus() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (v: { id: string; status: 'published' | 'hidden'; note: string }) => {
      const { error } = await supabase.rpc('admin_set_review_status', { p_id: v.id, p_status: v.status, p_note: v.note });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reviews'] }),
  });
}
