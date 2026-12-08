import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Database } from '../../lib/database.types';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

export type NotificationRow = Database['public']['Tables']['notifications']['Row'];

const key = (userId: string | undefined) => ['notifications', userId] as const;

/** Latest 50 notifications. Polled every minute and on screen focus (no realtime yet). */
export function useNotifications() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: key(userId),
    enabled: userId !== undefined,
    refetchInterval: 60_000,
    queryFn: async (): Promise<NotificationRow[]> => {
      const { data, error } = await requireSupabase()
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useUnreadCount(): number {
  const q = useNotifications();
  return (q.data ?? []).filter((n) => n.read_at === null).length;
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async () => {
      const { error } = await requireSupabase().rpc('mark_notifications_read', {});
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(userId) }),
  });
}

/** Turns a notification's data into display params (all values are plain strings). */
export function notificationParams(n: NotificationRow): Record<string, string> {
  const d = (n.data ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  return {
    name: str(d.name),
    // Verification decisions carry the moderator's note as `note`.
    feedback: str(d.feedback) || str(d.note),
    submissionId: str(d.submission_id),
    feedbackId: str(d.feedback_id),
    photoId: str(d.photo_id),
    reportId: str(d.report_id),
    username: str(d.username),
    postId: str(d.post_id),
    kind: str(d.kind),
    conversationId: str(d.conversation_id),
    routeId: str(d.route_id),
    equipmentId: str(d.equipment_id),
    placeId: str(d.place_id),
    closed: typeof d.closed === 'number' ? String(d.closed) : '',
    days: typeof d.days === 'number' ? String(d.days) : '',
  };
}
