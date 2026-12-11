/** Quick add place (admin, published directly). */
import { type PlaceCreateOutput } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise } from './common';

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
