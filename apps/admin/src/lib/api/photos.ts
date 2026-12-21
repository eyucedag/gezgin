/** Place photos waiting for review. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise, type Tables } from './common';

export type PhotoRow = Tables['place_photos']['Row'] & { thumbUrl: string | null; fullUrl: string | null };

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
    meta: { toast: true },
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

/** Ids of suggestions that have at least one photo (for marking and sorting the queue). */
/** Suggestion ids whose photo was matched by coordinates only (needs a human check). */
export function useUnsurePhotoSubmissions() {
  return useQuery({
    queryKey: ['photos', 'unsure-ids'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const ids = new Set<string>();
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from('place_photos').select('submission_id').eq('match_unsure', true).not('submission_id', 'is', null).order('id').range(from, from + 999);
        if (error) raise(error);
        for (const r of data ?? []) if (r.submission_id) ids.add(r.submission_id);
        if (!data || data.length < 1000) break;
      }
      return ids;
    },
  });
}

export function useSubmissionsWithPhotos() {
  return useQuery({
    queryKey: ['photos', 'submission-ids'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const ids = new Set<string>();
      const PAGE = 1000;
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase
          .from('place_photos')
          .select('submission_id')
          .not('submission_id', 'is', null)
          .order('id')
          .range(from, from + PAGE - 1);
        if (error) raise(error);
        for (const r of data ?? []) if (r.submission_id) ids.add(r.submission_id);
        if ((data?.length ?? 0) < PAGE) break;
      }
      return ids;
    },
  });
}
