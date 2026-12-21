/** Video posts waiting for approval, and storage usage. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise } from './common';

export interface PendingVideoPost {
  id: string;
  author_username: string;
  author_name: string;
  title: string | null;
  body: string;
  created_at: string;
  videoPath: string | null;
}

export function usePendingVideos() {
  return useQuery({
    queryKey: ['videos', 'pending'],
    refetchInterval: 60_000,
    queryFn: async (): Promise<PendingVideoPost[]> => {
      const { data, error } = await supabase.rpc('admin_pending_video_posts');
      if (error) raise(error);
      return (data ?? []).map((p) => {
        const media = Array.isArray(p.media) ? (p.media as { kind?: unknown; storage_path?: unknown }[]) : [];
        const v = media.find((m) => m.kind === 'video');
        return {
          id: p.id,
          author_username: p.author_username,
          author_name: p.author_name,
          title: p.title,
          body: p.body,
          created_at: p.created_at,
          videoPath: typeof v?.storage_path === 'string' ? v.storage_path : null,
        };
      });
    },
  });
}

export function useVideoSignedUrl(path: string | null) {
  return useQuery({
    queryKey: ['video-url', path],
    enabled: !!path,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from('post-videos').createSignedUrl(path ?? '', 3600);
      if (error) raise(error);
      return data?.signedUrl ?? null;
    },
  });
}

export function useReviewVideo() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (v: { id: string; approve: boolean; reason?: string }) => {
      const { error } = await supabase.rpc('admin_review_video_post', { p_post: v.id, p_approve: v.approve, p_reason: v.reason || undefined });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['videos'] }),
  });
}

export function useStorageUsage() {
  return useQuery({
    queryKey: ['storage-usage'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_storage_usage');
      if (error) raise(error);
      return data ?? [];
    },
  });
}
