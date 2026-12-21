/** Content reports (people, posts, comments, messages) and their moderation. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise } from './common';

export interface ContentReportRow {
  id: string;
  target_kind: 'user' | 'post' | 'comment' | 'message';
  target_user_id: string | null;
  target_username: string | null;
  target_name: string | null;
  reporter_username: string | null;
  reason: string;
  details: string | null;
  snapshot: Record<string, unknown>;
  status: 'open' | 'resolved' | 'dismissed';
  action: string | null;
  admin_note: string | null;
  created_at: string;
  open_reports_on_user: number;
  target_restricted_until: string | null;
  target_suspended: boolean;
}

export function useContentReports(status: 'open' | 'resolved' | 'dismissed' | 'all') {
  return useQuery({
    queryKey: ['content-reports', status],
    refetchInterval: 60_000,
    queryFn: async (): Promise<ContentReportRow[]> => {
      const { data, error } = await supabase.rpc('admin_content_reports', { p_status: status });
      if (error) raise(error);
      return (data ?? []) as ContentReportRow[];
    },
  });
}

export function useModerate() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (v: { kind: 'resolve'; id: string; action: string; days?: number; note?: string } | { kind: 'reinstate'; userId: string }) => {
      const { error } =
        v.kind === 'resolve'
          ? await supabase.rpc('admin_resolve_report', { p_id: v.id, p_action: v.action, ...(v.days ? { p_days: v.days } : {}), ...(v.note ? { p_note: v.note } : {}) })
          : await supabase.rpc('admin_reinstate_user', { p_user: v.userId });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['content-reports'] }),
  });
}
