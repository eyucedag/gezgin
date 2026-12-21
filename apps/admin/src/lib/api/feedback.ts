/** Bug reports and suggestions sent from the app. */
import type { Database } from '@gezgin/shared/src/database.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise, type Tables } from './common';

export type FeedbackStatus = Database['public']['Enums']['feedback_status'];
export type FeedbackRow = Tables['feedback_reports']['Row'];

export function useFeedbackList(status: FeedbackStatus | 'all') {
  return useQuery({
    queryKey: ['feedback', status],
    refetchInterval: 60_000,
    queryFn: async () => {
      let q = supabase.from('feedback_reports').select('*').order('created_at', { ascending: false }).limit(500);
      if (status !== 'all') q = q.eq('status', status);
      const { data, error } = await q;
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export function useFeedback(id: string) {
  return useQuery({
    queryKey: ['feedback', 'one', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('feedback_reports').select('*').eq('id', id).maybeSingle();
      if (error) raise(error);
      return data;
    },
  });
}

export function useScreenshotUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ['screenshot', path],
    enabled: !!path,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from('feedback').createSignedUrl(path ?? '', 600);
      if (error) raise(error);
      return data?.signedUrl ?? null;
    },
  });
}

export function useSetFeedbackStatus() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (v: { id: string; status: FeedbackStatus }) => {
      const { error } = await supabase.rpc('admin_set_feedback_status', { p_feedback_id: v.id, p_status: v.status });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['feedback'] }),
  });
}
