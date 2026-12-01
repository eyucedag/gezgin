import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import type { Database } from '../../lib/database.types';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';
import { uploadJpeg } from '../media/pickImage';

export type FeedbackKind = Database['public']['Enums']['feedback_kind'];
export type FeedbackStatus = Database['public']['Enums']['feedback_status'];
export type FeedbackRow = Database['public']['Tables']['feedback_reports']['Row'];
export const FEEDBACK_KINDS: readonly FeedbackKind[] = ['bug', 'wrong_info', 'suggestion'];
export const FEEDBACK_SCREENSHOT_MAX_BYTES = 3 * 1024 * 1024;

export function useSubmitFeedback() {
  const userId = useAuthStore((s) => s.session?.user.id);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ kind, description, screenshotUri }: { kind: FeedbackKind; description: string; screenshotUri: string | null }) => {
      if (!userId) throw new Error('not signed in');
      const path = screenshotUri ? await uploadJpeg('feedback', userId, screenshotUri, FEEDBACK_SCREENSHOT_MAX_BYTES) : undefined;
      const { error } = await requireSupabase().rpc('submit_feedback', {
        p_kind: kind,
        p_description: description,
        p_screenshot_path: path,
        p_app_version: Constants.expoConfig?.version ?? undefined,
        p_platform: Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web',
        p_os_version: String(Platform.Version),
        p_device_model: Device.modelName ?? undefined,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['feedback'] }),
  });
}

export function useFeedbackList(status: FeedbackStatus | 'all') {
  return useQuery({
    queryKey: ['feedback', 'list', status],
    refetchInterval: 60_000,
    queryFn: async (): Promise<FeedbackRow[]> => {
      let q = requireSupabase().from('feedback_reports').select('*').order('created_at', { ascending: false }).limit(200);
      if (status !== 'all') q = q.eq('status', status);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useFeedback(id: string) {
  return useQuery({
    queryKey: ['feedback', 'one', id],
    queryFn: async (): Promise<FeedbackRow | null> => {
      const { data, error } = await requireSupabase().from('feedback_reports').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

/** Short-lived signed URL for a private screenshot (admins only, by storage policy). */
export function useScreenshotUrl(path: string | null) {
  return useQuery({
    queryKey: ['feedback', 'screenshot', path],
    enabled: !!path,
    staleTime: 4 * 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().storage.from('feedback').createSignedUrl(path ?? '', 300);
      if (error) throw error;
      return data.signedUrl;
    },
  });
}

export function useSetFeedbackStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: FeedbackStatus }) => {
      const { error } = await requireSupabase().rpc('admin_set_feedback_status', { p_feedback_id: id, p_status: status });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['feedback'] }),
  });
}
