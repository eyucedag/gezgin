/** KVKK data-subject requests. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise, type Tables } from './common';

export type DataRequestStatus = 'open' | 'answered';
export type DataRequestRow = Tables['data_requests']['Row'];

export function useDataRequests(status: DataRequestStatus | 'all') {
  return useQuery({
    queryKey: ['data-requests', status],
    refetchInterval: 60_000,
    queryFn: async () => {
      let q = supabase.from('data_requests').select('*').order('due_at', { ascending: true }).limit(500);
      if (status !== 'all') q = q.eq('status', status);
      const { data, error } = await q;
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export function useAnswerDataRequest() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (v: { id: string; answer: string }) => {
      const { error } = await supabase.rpc('admin_answer_data_request', { p_id: v.id, p_answer: v.answer });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['data-requests'] }),
  });
}
