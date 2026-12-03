import type { Database } from '@gezgin/shared/src/database.types';
import { parseLocation } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';

type Tables = Database['public']['Tables'];
export type SubmissionStatus = Database['public']['Enums']['submission_status'];
export type FeedbackStatus = Database['public']['Enums']['feedback_status'];
export type PlaceReportStatus = Database['public']['Enums']['place_report_status'];
export type SubmissionRow = Tables['place_submissions']['Row'] & { lng: number; lat: number };
export type PhotoRow = Tables['place_photos']['Row'] & { thumbUrl: string | null; fullUrl: string | null };
export type FeedbackRow = Tables['feedback_reports']['Row'];
export type LogRow = Tables['moderation_logs']['Row'];

const raise = (error: unknown): never => {
  throw error;
};

export function useRoles(userId: string | undefined) {
  return useQuery({
    queryKey: ['roles', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('user_roles').select('role').eq('user_id', userId ?? '');
      if (error) raise(error);
      return (data ?? []).map((r) => r.role);
    },
  });
}

// ---------- Submissions ----------
const withCoords = (rows: Tables['place_submissions']['Row'][]): SubmissionRow[] =>
  rows.flatMap((r) => {
    const loc = parseLocation(r.location);
    return loc ? [{ ...r, ...loc }] : [];
  });

export function useSubmissions(statuses: SubmissionStatus[]) {
  return useQuery({
    queryKey: ['submissions', statuses.join(',')],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('place_submissions')
        .select('*')
        .in('status', statuses)
        .order('created_at', { ascending: true })
        .limit(500);
      if (error) raise(error);
      return withCoords(data ?? []);
    },
  });
}

export function useSubmission(id: string) {
  return useQuery({
    queryKey: ['submission', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('place_submissions').select('*').eq('id', id).maybeSingle();
      if (error) raise(error);
      return data ? (withCoords([data])[0] ?? null) : null;
    },
  });
}

export function useDuplicates(s: SubmissionRow | null | undefined) {
  return useQuery({
    queryKey: ['duplicates', s?.id],
    enabled: !!s,
    queryFn: async () => {
      if (!s) return [];
      const { data, error } = await supabase.rpc('find_duplicate_candidates', {
        p_lng: s.lng,
        p_lat: s.lat,
        p_subcategory: s.subcategory,
        p_name: s.name,
      });
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export function useClaim() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('admin_claim_submission', { p_submission_id: id });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['submission'] }),
  });
}

export function useReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string; action: 'approve' | 'request_changes' | 'reject'; feedback?: string }) => {
      const { error } = await supabase.rpc('admin_review_submission', {
        p_submission_id: v.id,
        p_action: v.action,
        p_feedback: v.feedback || undefined,
      });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useUsernames(ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter((x): x is string => !!x))].sort();
  return useQuery({
    queryKey: ['usernames', unique.join(',')],
    enabled: unique.length > 0,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_usernames', { p_ids: unique });
      if (error) raise(error);
      return Object.fromEntries((data ?? []).map((r) => [r.id, r.username])) as Record<string, string>;
    },
  });
}

// ---------- Photos ----------
async function signed(rows: Tables['place_photos']['Row'][]): Promise<PhotoRow[]> {
  if (rows.length === 0) return [];
  const { data, error } = await supabase.storage.from('place-photos').createSignedUrls(rows.flatMap((r) => [r.thumb_path, r.storage_path]), 3600);
  if (error) raise(error);
  const url = new Map((data ?? []).map((d) => [d.path, d.signedUrl ?? null]));
  return rows.map((r) => ({ ...r, thumbUrl: url.get(r.thumb_path) ?? null, fullUrl: url.get(r.storage_path) ?? null }));
}

export function usePendingPhotos() {
  return useQuery({
    queryKey: ['photos', 'pending'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from('place_photos').select('*').eq('status', 'pending').not('place_id', 'is', null).order('created_at').limit(200);
      if (error) raise(error);
      return signed(data ?? []);
    },
  });
}

/** Photos sent with a suggestion (reviewed together with the suggestion). */
export function useSubmissionPhotos(submissionId: string | undefined) {
  return useQuery({
    queryKey: ['photos', 'submission', submissionId],
    enabled: !!submissionId,
    queryFn: async () => {
      const { data, error } = await supabase.from('place_photos').select('*').eq('submission_id', submissionId ?? '').order('created_at');
      if (error) raise(error);
      return signed(data ?? []);
    },
  });
}

export function usePhoto(id: string) {
  return useQuery({
    queryKey: ['photo', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('place_photos').select('*').eq('id', id).maybeSingle();
      if (error) raise(error);
      return data ? ((await signed([data]))[0] ?? null) : null;
    },
  });
}

export function useReviewPhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string; approve: boolean; reason?: string }) => {
      const { error } = await supabase.rpc('admin_review_photo', { p_photo_id: v.id, p_approve: v.approve, p_reason: v.reason || undefined });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function usePlaceNames(ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter((x): x is string => !!x))].sort();
  return useQuery({
    queryKey: ['placeNames', unique.join(',')],
    enabled: unique.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from('places').select('id, name').in('id', unique);
      if (error) raise(error);
      return Object.fromEntries((data ?? []).map((r) => [r.id, r.name])) as Record<string, string>;
    },
  });
}

// ---------- Feedback ----------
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
    mutationFn: async (v: { id: string; status: FeedbackStatus }) => {
      const { error } = await supabase.rpc('admin_set_feedback_status', { p_feedback_id: v.id, p_status: v.status });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['feedback'] }),
  });
}

// ---------- Wrong-info reports ----------
export type PlaceReportRow = Tables['place_reports']['Row'] & { place_name: string | null };

export function usePlaceReports(status: PlaceReportStatus | 'all') {
  return useQuery({
    queryKey: ['place-reports', status],
    refetchInterval: 60_000,
    queryFn: async (): Promise<PlaceReportRow[]> => {
      let q = supabase.from('place_reports').select('*, places(name)').order('created_at', { ascending: false }).limit(500);
      if (status !== 'all') q = q.eq('status', status);
      const { data, error } = await q;
      if (error) raise(error);
      return (data ?? []).map(({ places, ...r }) => ({ ...r, place_name: places?.name ?? null }));
    },
  });
}

export function usePlaceReport(id: string) {
  return useQuery({
    queryKey: ['place-reports', 'one', id],
    queryFn: async (): Promise<PlaceReportRow | null> => {
      const { data, error } = await supabase.from('place_reports').select('*, places(name)').eq('id', id).maybeSingle();
      if (error) raise(error);
      if (!data) return null;
      const { places, ...r } = data;
      return { ...r, place_name: places?.name ?? null };
    },
  });
}

/** Public place card data (same RPC the app uses); null when the place is no longer published. */
export function usePlaceSummary(id: string | null | undefined) {
  return useQuery({
    queryKey: ['place-summary', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('place_detail', { place_id: id ?? '' });
      if (error) raise(error);
      const d = data as { lng?: unknown; lat?: unknown; subcategory?: unknown; description?: unknown } | null;
      if (!d || typeof d.lng !== 'number' || typeof d.lat !== 'number' || typeof d.subcategory !== 'string') return null;
      return { lng: d.lng, lat: d.lat, subcategory: d.subcategory, description: typeof d.description === 'string' ? d.description : '' };
    },
  });
}

export function useSetPlaceReportStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string; status: PlaceReportStatus }) => {
      const { error } = await supabase.rpc('admin_set_place_report_status', { p_report_id: v.id, p_status: v.status });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['place-reports'] }),
  });
}

// ---------- Video posts ----------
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

// ---------- Audit log ----------
export function useLogs() {
  return useQuery({
    queryKey: ['logs'],
    queryFn: async () => {
      const { data, error } = await supabase.from('moderation_logs').select('*').order('created_at', { ascending: false }).limit(200);
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export const errorMessage = (e: unknown): string => {
  const err = e as { code?: string; message?: string } | null;
  if (err?.code === '42501') return 'Bu işlem için yetkin yok.';
  if (err?.code === 'P0409') return 'Bu başvuruyu başka bir yönetici inceliyor.';
  if (err?.code === '23514') return 'Geçersiz işlem (not gerekiyor ya da kayıt artık beklemiyor).';
  return 'Bir hata oluştu. Tekrar dene.';
};

// ---------- Content reports (people, posts, comments, messages) ----------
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
