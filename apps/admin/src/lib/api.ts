import type { Database } from '@gezgin/shared/src/database.types';
import { parseLocation, type PlaceCreateOutput } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabase';

type Tables = Database['public']['Tables'];
export type SubmissionStatus = Database['public']['Enums']['submission_status'];
export type FeedbackStatus = Database['public']['Enums']['feedback_status'];
export type PlaceReportStatus = Database['public']['Enums']['place_report_status'];
export type SubmissionRow = Tables['place_submissions']['Row'] & { lng: number; lat: number };
export type PhotoRow = Tables['place_photos']['Row'] & { thumbUrl: string | null; fullUrl: string | null };
export type FeedbackRow = Tables['feedback_reports']['Row'];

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

// ---------- Verification requests (C2 "doğrulanmış gezgin") ----------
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
    mutationFn: async (v: { id: string; approve: boolean; note: string }) => {
      const { error } = await supabase.rpc('mod_review_verification', { p_id: v.id, p_approve: v.approve, p_note: v.note });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['verifications'] }),
  });
}

// ---------- Users ----------
export type UserRow = Database['public']['Functions']['admin_find_users']['Returns'][number];

export function useFindUsers(query: string) {
  return useQuery({
    queryKey: ['users', query],
    queryFn: async (): Promise<UserRow[]> => {
      const { data, error } = await supabase.rpc('admin_find_users', { p_query: query });
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export function useUserAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (
      v: { kind: 'moderator'; userId: string; on: boolean } | { kind: 'verified'; userId: string; on: boolean; note: string } | { kind: 'reinstate'; userId: string },
    ) => {
      const { error } =
        v.kind === 'moderator'
          ? v.on
            ? await supabase.rpc('assign_role', { target_user: v.userId, new_role: 'moderator' })
            : await supabase.rpc('revoke_role', { target_user: v.userId, old_role: 'moderator' })
          : v.kind === 'verified'
            ? await supabase.rpc('mod_set_verified', { p_user: v.userId, p_verified: v.on, p_note: v.note })
            : await supabase.rpc('admin_reinstate_user', { p_user: v.userId });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

// ---------- Reviews ----------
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
    mutationFn: async (v: { id: string; status: 'published' | 'hidden'; note: string }) => {
      const { error } = await supabase.rpc('admin_set_review_status', { p_id: v.id, p_status: v.status, p_note: v.note });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reviews'] }),
  });
}

// ---------- Places: search and merge duplicates ----------
export type AdminPlaceRow = Database['public']['Functions']['admin_find_places']['Returns'][number];

export function useFindPlaces(query: string) {
  return useQuery({
    queryKey: ['admin-places', query],
    enabled: query.trim().length >= 2,
    queryFn: async (): Promise<AdminPlaceRow[]> => {
      const { data, error } = await supabase.rpc('admin_find_places', { p_query: query.trim() });
      if (error) raise(error);
      return data ?? [];
    },
  });
}

/** Nearby published places of the same category (the duplicate check used for submissions), without the place itself. */
export function usePlaceDuplicates(p: AdminPlaceRow | null | undefined) {
  return useQuery({
    queryKey: ['place-duplicates', p?.id],
    enabled: !!p,
    queryFn: async () => {
      if (!p) return [];
      const { data, error } = await supabase.rpc('find_duplicate_candidates', { p_lng: p.lng, p_lat: p.lat, p_subcategory: p.subcategory, p_name: p.name });
      if (error) raise(error);
      return (data ?? []).filter((d) => d.id !== p.id);
    },
  });
}

export function useMergePlace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { source: string; target: string; note: string }) => {
      const { data, error } = await supabase.rpc('admin_merge_place', { p_source: v.source, p_target: v.target, p_note: v.note });
      if (error) raise(error);
      return (data ?? {}) as Record<string, number | string>;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-places'] }),
  });
}

/** Opening hours, season and price as stored on the place (read through place_detail). */
export interface PlaceInfo {
  opening_hours: string | null;
  season_months: number[] | null;
  price_kind: PlacePriceKind | null;
  price_note: string | null;
  info_updated_at: string | null;
  open_confirmations: number;
  closed_reports: number;
}
export type PlacePriceKind = Database['public']['Enums']['place_price_kind'];

export function usePlaceInfo(id: string) {
  return useQuery({
    queryKey: ['admin-place-info', id],
    queryFn: async (): Promise<PlaceInfo | null> => {
      const { data, error } = await supabase.rpc('place_detail', { place_id: id });
      if (error) raise(error);
      if (data === null || typeof data !== 'object' || Array.isArray(data)) return null;
      const d = data as Record<string, unknown>;
      const strOrNull = (v: unknown) => (typeof v === 'string' ? v : null);
      return {
        opening_hours: strOrNull(d.opening_hours),
        season_months: Array.isArray(d.season_months) ? d.season_months.filter((m): m is number => typeof m === 'number') : null,
        price_kind: d.price_kind === 'free' || d.price_kind === 'paid' || d.price_kind === 'donation' ? d.price_kind : null,
        price_note: strOrNull(d.price_note),
        info_updated_at: strOrNull(d.info_updated_at),
        open_confirmations: typeof d.open_confirmations === 'number' ? d.open_confirmations : 0,
        closed_reports: typeof d.closed_reports === 'number' ? d.closed_reports : 0,
      };
    },
  });
}

export function useSetPlaceInfo(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { hours: string; months: number[]; priceKind: PlacePriceKind | null; priceNote: string }) => {
      const { error } = await supabase.rpc('admin_set_place_info', {
        p_place_id: id,
        p_opening_hours: v.hours,
        p_season_months: v.months,
        // null clears the price; the generated type does not mark the argument nullable.
        p_price_kind: v.priceKind as PlacePriceKind,
        p_price_note: v.priceNote,
      });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-place-info', id] }),
  });
}

// ---------- Settings ----------
export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('app_settings').select('key, value, updated_at').order('key');
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export function useSetSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { key: string; value: number }) => {
      const { error } = await supabase.rpc('admin_set_setting', { p_key: v.key, p_value: v.value });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
  });
}

// ---------- Quick add place (admin, published directly) ----------
const PHOTO_BUCKET = 'place-photos';
const PHOTO_FULL_PX = 1600;
const PHOTO_THUMB_PX = 400;
const PHOTO_MAX_BYTES = 3 * 1024 * 1024;

/** Resize to JPEG in the browser (re-encoding through a canvas drops EXIF, including GPS). */
async function toJpeg(file: File, maxPx: number, quality: number): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, maxPx / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  if (!blob) throw new Error('image encode failed');
  if (blob.size > PHOTO_MAX_BYTES) throw new Error('image too large');
  return { blob, width, height };
}

export function useAddPlace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ values: v, files }: { values: PlaceCreateOutput; files: File[] }) => {
      const { data: auth } = await supabase.auth.getUser();
      const userId = auth.user?.id;
      if (!userId) throw new Error('not signed in');
      const uploaded: string[] = [];
      const cleanup = async () => {
        if (uploaded.length > 0) await supabase.storage.from(PHOTO_BUCKET).remove(uploaded);
      };
      try {
        const photos: { storage_path: string; thumb_path: string; width: number; height: number }[] = [];
        for (const file of files) {
          const id = crypto.randomUUID();
          const full = await toJpeg(file, PHOTO_FULL_PX, 0.8);
          const thumb = await toJpeg(file, PHOTO_THUMB_PX, 0.7);
          for (const [blob, name] of [
            [full.blob, `${userId}/${id}.jpg`],
            [thumb.blob, `${userId}/${id}_t.jpg`],
          ] as const) {
            const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(name, blob, { contentType: 'image/jpeg', upsert: false });
            if (error) throw error;
            uploaded.push(name);
          }
          photos.push({ storage_path: `${userId}/${id}.jpg`, thumb_path: `${userId}/${id}_t.jpg`, width: full.width, height: full.height });
        }
        const { data, error } = await supabase.rpc('admin_add_place', {
          p_photos: photos,
          p_name: v.name,
          p_subcategory: v.subcategory,
          p_lng: v.lng,
          p_lat: v.lat,
          p_source_kind: v.sourceKind,
          p_description: v.description,
          p_attributes: v.attributes,
          p_sensitivity: v.sensitivity,
          p_source_url: v.sourceUrl === '' ? undefined : v.sourceUrl,
          p_extra_subcategories: v.extraSubcategories,
        });
        if (error) throw error;
        return data;
      } catch (e) {
        await cleanup();
        throw e;
      }
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['places'] }),
  });
}

/** Places of the same kind already near the chosen point (shown as a warning before adding). */
export function useDuplicateCandidates(point: { lng: number; lat: number } | null, subcategory: string, name: string) {
  return useQuery({
    queryKey: ['duplicates', point?.lng, point?.lat, subcategory, name.trim()],
    enabled: point !== null && subcategory !== '',
    queryFn: async () => {
      const { data, error } = await supabase.rpc('find_duplicate_candidates', {
        p_lng: point?.lng ?? 0,
        p_lat: point?.lat ?? 0,
        p_subcategory: subcategory,
        p_name: name.trim() || undefined,
      });
      if (error) raise(error);
      return data ?? [];
    },
  });
}

// ---------- KVKK data-subject requests ----------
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
    mutationFn: async (v: { id: string; answer: string }) => {
      const { error } = await supabase.rpc('admin_answer_data_request', { p_id: v.id, p_answer: v.answer });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['data-requests'] }),
  });
}


export type { ClientErrorRow } from './clientErrors';

/** Automatic app error reports of the last `days` days (newest first, at most 1000). */
export function useClientErrors(days: number) {
  return useQuery({
    queryKey: ['client-errors', days],
    refetchInterval: 60_000,
    queryFn: async () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase.from('client_errors').select('*').gte('created_at', since).order('created_at', { ascending: false }).limit(1000);
      if (error) raise(error);
      return data ?? [];
    },
  });
}
