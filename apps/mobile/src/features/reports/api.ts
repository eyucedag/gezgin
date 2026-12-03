import type { ContentReportReason } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

export type ReportKind = 'user' | 'post' | 'comment' | 'message';

export function useReportContent() {
  return useMutation({
    mutationFn: async (v: { kind: ReportKind; id: string; reason: ContentReportReason; details: string }) => {
      const { error } = await requireSupabase().rpc('report_content', { p_kind: v.kind, p_id: v.id, p_reason: v.reason, p_details: v.details.trim() || undefined });
      if (error) throw error;
    },
  });
}

/** Restricted until / suspended, for the banner on my profile. */
export function useAccountStatus() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['account-status', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_account_status');
      if (error) throw error;
      const row = data?.[0];
      return { restrictedUntil: row?.restricted_until ?? null, suspended: row?.suspended ?? false };
    },
  });
}

const reportSchema = z.object({
  id: z.uuid(),
  target_kind: z.enum(['user', 'post', 'comment', 'message']),
  target_id: z.uuid(),
  target_user_id: z.uuid().nullable(),
  target_username: z.string().nullable(),
  target_name: z.string().nullable(),
  reporter_username: z.string().nullable(),
  reason: z.enum(['spam', 'inappropriate', 'harassment', 'other']),
  details: z.string().nullable(),
  snapshot: z.record(z.string(), z.unknown()),
  status: z.enum(['open', 'resolved', 'dismissed']),
  action: z.string().nullable(),
  admin_note: z.string().nullable(),
  created_at: z.string(),
  resolved_at: z.string().nullable(),
  open_reports_on_user: z.number(),
  target_restricted_until: z.string().nullable(),
  target_suspended: z.boolean(),
});
export type ContentReport = z.infer<typeof reportSchema>;

export function useContentReports(status: 'open' | 'resolved' | 'dismissed' | 'all') {
  return useQuery({
    queryKey: ['content-reports', status],
    queryFn: async (): Promise<ContentReport[]> => {
      const { data, error } = await requireSupabase().rpc('admin_content_reports', { p_status: status });
      if (error) throw error;
      return z.array(reportSchema).parse(data ?? []);
    },
  });
}

export type ModerationAction = 'dismiss' | 'hide' | 'warn' | 'restrict' | 'suspend';

export function useModerate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { kind: 'resolve'; id: string; action: ModerationAction; days?: number; note?: string } | { kind: 'reinstate'; userId: string }) => {
      const sb = requireSupabase();
      const { error } =
        v.kind === 'resolve'
          ? await sb.rpc('admin_resolve_report', { p_id: v.id, p_action: v.action, ...(v.days ? { p_days: v.days } : {}), ...(v.note ? { p_note: v.note } : {}) })
          : await sb.rpc('admin_reinstate_user', { p_user: v.userId });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['content-reports'] }),
  });
}
