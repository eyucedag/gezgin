/** Place suggestions waiting for review. */
import type { Database } from '@gezgin/shared/src/database.types';
import { parseLocation } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise, type Tables } from './common';

export type SubmissionStatus = Database['public']['Enums']['submission_status'];
export type SubmissionRow = Tables['place_submissions']['Row'] & { lng: number; lat: number };

const withCoords = (rows: Tables['place_submissions']['Row'][]): SubmissionRow[] =>
  rows.flatMap((r) => {
    const loc = parseLocation(r.location);
    return loc ? [{ ...r, ...loc }] : [];
  });

export function useSubmissions(statuses: SubmissionStatus[], newestFirst = false) {
  return useQuery({
    queryKey: ['submissions', statuses.join(','), newestFirst],
    refetchInterval: 60_000,
    queryFn: async () => {
      // PostgREST caps one response; fetch every page so large imports are fully listed.
      const PAGE = 500;
      const all: Tables['place_submissions']['Row'][] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase
          .from('place_submissions')
          .select('*')
          .in('status', statuses)
          .order('created_at', { ascending: !newestFirst })
          .order('id', { ascending: true })
          .range(from, from + PAGE - 1);
        if (error) raise(error);
        all.push(...(data ?? []));
        if ((data?.length ?? 0) < PAGE) break;
      }
      return withCoords(all);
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
    meta: { toast: true },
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

/** Province name of a point (staff only). Null outside Türkiye. */
export function useProvinceOf(lat: number, lng: number) {
  return useQuery({
    queryKey: ['province-of', lat, lng],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_province_of', { p_lat: lat, p_lng: lng });
      if (error) raise(error);
      return data;
    },
  });
}

/** District name of a point (staff only). Null where no boundary was imported. */
export function useDistrictOf(lat: number, lng: number) {
  return useQuery({
    queryKey: ['district-of', lat, lng],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_district_of', { p_lat: lat, p_lng: lng });
      if (error) raise(error);
      return data;
    },
  });
}

/** Number of approved suggestions (head count, no rows). */
export function useApprovedCount() {
  return useQuery({
    queryKey: ['submissions', 'approved-count'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { count, error } = await supabase.from('place_submissions').select('id', { count: 'exact', head: true }).eq('status', 'approved');
      if (error) raise(error);
      return count ?? 0;
    },
  });
}

export type SubmissionEdit = {
  id: string;
  name: string;
  subcategory: string;
  extraSubcategories: string[];
  description: string;
  attributes: Record<string, string | boolean>;
  sensitivity: 'public' | 'approximate';
};

/** Admin correction of a suggestion that still awaits a decision. */
export function useUpdateSubmission(approved = false) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: SubmissionEdit) => {
      const { error } = await supabase.rpc(approved ? 'admin_update_approved_submission' : 'admin_update_submission', {
        p_submission_id: v.id,
        p_name: v.name,
        p_subcategory: v.subcategory,
        p_description: v.description,
        p_attributes: v.attributes,
        p_sensitivity: v.sensitivity,
        p_extra_subcategories: v.extraSubcategories,
      });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** Takes the published place of an approved suggestion off the map (archived, can be restored in the database). */
export function useArchivePlace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (placeId: string) => {
      const { error } = await supabase.rpc('admin_archive_place', { place_id: placeId });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** Takes the places of several approved suggestions off the map one by one (same RPC as the single removal); returns the submission ids that failed. */
export function useBulkArchive() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (items: { id: string; placeId: string }[]) => {
      const failed: string[] = [];
      for (const it of items) {
        const { error } = await supabase.rpc('admin_archive_place', { place_id: it.placeId });
        if (error) failed.push(it.id);
      }
      return failed;
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** Permanently deletes the places (and their suggestions) of approved bulk suggestions; returns the ids of the places that were really deleted (used or user-made places are skipped by the database). */
export function useDeletePlaces() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (placeIds: string[]) => {
      const { data, error } = await supabase.rpc('admin_delete_places', { p_place_ids: placeIds });
      if (error) raise(error);
      return data ?? [];
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** Rejects several suggestions one by one (same RPC as the single reject); returns the ids that failed. */
export function useBulkReject() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (v: { ids: string[]; feedback: string }) => {
      const failed: string[] = [];
      for (const id of v.ids) {
        const { error } = await supabase.rpc('admin_review_submission', { p_submission_id: id, p_action: 'reject', p_feedback: v.feedback });
        if (error) failed.push(id);
      }
      return failed;
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** Removes only the photos of the given bulk-imported suggestions, open or approved (the suggestions and places stay); returns how many photos went. */
export function useRemoveSubmissionPhotos() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const { data, error } = await supabase.rpc('admin_remove_submission_photos', { p_submission_ids: ids });
      if (error) raise(error);
      return data ?? 0;
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}
