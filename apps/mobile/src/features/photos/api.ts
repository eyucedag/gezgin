import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import type { Database } from '../../lib/database.types';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';
import { prepareImage, uploadJpeg, type PickedAsset } from '../media/pickImage';

export type PhotoRow = Database['public']['Tables']['place_photos']['Row'];
export type PhotoWithUrls = PhotoRow & { thumbUrl: string | null; fullUrl: string | null };

const BUCKET = 'place-photos';
export const PHOTO_MAX_BYTES = 3 * 1024 * 1024;
export const PHOTO_FULL_PX = 1600;
export const PHOTO_THUMB_PX = 400;

/** Short-lived signed URLs (bucket is private; storage policies decide who may sign). */
async function withSignedUrls(rows: PhotoRow[]): Promise<PhotoWithUrls[]> {
  if (rows.length === 0) return [];
  const paths = rows.flatMap((r) => [r.thumb_path, r.storage_path]);
  const { data, error } = await requireSupabase().storage.from(BUCKET).createSignedUrls(paths, 3600);
  if (error) throw error;
  const url = new Map((data ?? []).map((d) => [d.path, d.signedUrl ?? null]));
  return rows.map((r) => ({ ...r, thumbUrl: url.get(r.thumb_path) ?? null, fullUrl: url.get(r.storage_path) ?? null }));
}

/** Signed thumbnail URLs for list rows (approved photos are readable by everyone). Failures leave rows without a picture. */
export async function signThumbs(paths: readonly string[]): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map();
  const { data, error } = await requireSupabase().storage.from(BUCKET).createSignedUrls([...paths], 3600);
  if (error) return new Map();
  return new Map((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as const] : [])));
}

export const photoKeys = {
  place: (placeId: string) => ['photos', 'place', placeId] as const,
  pending: ['photos', 'pending'] as const,
  one: (id: string) => ['photos', 'one', id] as const,
};

/** Approved photos of a place plus the viewer's own pending/rejected ones (RLS decides). */
export function usePlacePhotos(placeId: string) {
  return useQuery({
    queryKey: photoKeys.place(placeId),
    staleTime: 30 * 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase()
        .from('place_photos')
        .select('*')
        .eq('place_id', placeId)
        .in('status', ['approved', 'pending'])
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      return withSignedUrls(data ?? []);
    },
  });
}

export function useUploadPlacePhoto(placeId: string) {
  const userId = useAuthStore((s) => s.session?.user.id);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ asset, caption }: { asset: PickedAsset; caption: string }) => {
      if (!userId) throw new Error('not signed in');
      const id = randomUUID();
      const full = await prepareImage(asset, PHOTO_FULL_PX, 0.8);
      const thumb = await prepareImage(asset, PHOTO_THUMB_PX, 0.7);
      const fullPath = await uploadJpeg(BUCKET, userId, full.uri, PHOTO_MAX_BYTES, id);
      const thumbPath = await uploadJpeg(BUCKET, userId, thumb.uri, PHOTO_MAX_BYTES, `${id}_t`);
      const { error } = await requireSupabase().rpc('submit_place_photo', {
        p_place_id: placeId,
        p_storage_path: fullPath,
        p_thumb_path: thumbPath,
        p_width: full.width,
        p_height: full.height,
        p_stayed: true,
        p_caption: caption.trim() || undefined,
      });
      if (error) {
        await requireSupabase().storage.from(BUCKET).remove([fullPath, thumbPath]);
        throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: photoKeys.place(placeId) }),
  });
}

// A type alias (not an interface) so it is assignable to the generated `Json` type.
export type NewPlacePhoto = {
  storage_path: string;
  thumb_path: string;
  width: number;
  height: number;
};

/**
 * Uploads photos for a place that is being added (before the place / suggestion exists). Returns the JSON the
 * `admin_add_place` / `suggest_place` RPCs expect, plus a cleanup that removes the files if the RPC fails.
 */
export const uploadNewPlacePhotos = (userId: string, assets: PickedAsset[]) => uploadPhotoSet(BUCKET, userId, assets);

/** Resizes (full + thumbnail, EXIF removed) and uploads photos to `<bucket>/<userId>/`; cleanup removes them again. */
export async function uploadPhotoSet(bucket: string, userId: string, assets: PickedAsset[]): Promise<{ photos: NewPlacePhoto[]; cleanup: () => Promise<void> }> {
  const uploaded: string[] = [];
  const cleanup = async () => {
    if (uploaded.length > 0) await requireSupabase().storage.from(bucket).remove(uploaded);
  };
  try {
    const photos: NewPlacePhoto[] = [];
    for (const asset of assets) {
      const id = randomUUID();
      const full = await prepareImage(asset, PHOTO_FULL_PX, 0.8);
      const thumb = await prepareImage(asset, PHOTO_THUMB_PX, 0.7);
      const fullPath = await uploadJpeg(bucket, userId, full.uri, PHOTO_MAX_BYTES, id);
      uploaded.push(fullPath);
      const thumbPath = await uploadJpeg(bucket, userId, thumb.uri, PHOTO_MAX_BYTES, `${id}_t`);
      uploaded.push(thumbPath);
      photos.push({ storage_path: fullPath, thumb_path: thumbPath, width: full.width, height: full.height });
    }
    return { photos, cleanup };
  } catch (e) {
    await cleanup();
    throw e;
  }
}

/** Photos sent with a suggestion (admins see them on the submission; the submitter sees their own). */
export function useSubmissionPhotos(submissionId: string | null) {
  return useQuery({
    queryKey: ['photos', 'submission', submissionId],
    enabled: submissionId !== null,
    queryFn: async () => {
      const { data, error } = await requireSupabase()
        .from('place_photos')
        .select('*')
        .eq('submission_id', submissionId ?? '')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return withSignedUrls(data ?? []);
    },
  });
}

/** Queue of photos added to existing places (suggestion photos are reviewed with the suggestion). */
export function usePendingPhotos() {
  return useQuery({
    queryKey: photoKeys.pending,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase()
        .from('place_photos')
        .select('*')
        .eq('status', 'pending')
        .not('place_id', 'is', null)
        .order('created_at', { ascending: true })
        .limit(100);
      if (error) throw error;
      return withSignedUrls(data ?? []);
    },
  });
}

export function usePhoto(id: string) {
  return useQuery({
    queryKey: photoKeys.one(id),
    queryFn: async () => {
      const { data, error } = await requireSupabase().from('place_photos').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      return data ? ((await withSignedUrls([data]))[0] ?? null) : null;
    },
  });
}

export function useReviewPhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, approve, reason }: { id: string; approve: boolean; reason?: string }) => {
      const { error } = await requireSupabase().rpc('admin_review_photo', { p_photo_id: id, p_approve: approve, p_reason: reason ?? undefined });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['photos'] }),
  });
}

/** Place names for admin lists (published places are publicly readable). */
export function usePlaceNames(ids: readonly string[]) {
  const unique = [...new Set(ids)].sort();
  return useQuery({
    queryKey: ['placeNames', unique.join(',')],
    enabled: unique.length > 0,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().from('places').select('id, name').in('id', unique);
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.id, r.name])) as Record<string, string>;
    },
  });
}
