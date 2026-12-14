import type { PlaceCreateOutput } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { parseLocation } from '@gezgin/shared';
import { z } from 'zod';
import type { Database } from '../../lib/database.types';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';
import { placeKeys } from '../places/api';
import { uploadNewPlacePhotos } from '../photos/api';
import type { PickedAsset } from '../media/pickImage';

export type SubmissionStatus = Database['public']['Enums']['submission_status'];

/** Submission as the app uses it (location decoded from the RPC/view columns). */
export const submissionSchema = z.object({
  id: z.uuid(),
  submitter_id: z.uuid().nullable(),
  status: z.enum(['pending_review', 'in_review', 'changes_requested', 'approved', 'rejected', 'archived']),
  name: z.string(),
  subcategory: z.string(),
  extra_subcategories: z.array(z.string()).default([]),
  description: z.string(),
  attributes: z.record(z.string(), z.union([z.string(), z.boolean()])),
  sensitivity: z.enum(['public', 'approximate', 'restricted']),
  source_kind: z.string(),
  source_name: z.string().nullable(),
  source_url: z.string().nullable(),
  reviewer_feedback: z.string().nullable(),
  reviewed_at: z.string().nullable(),
  resulting_place_id: z.uuid().nullable(),
  locked_by: z.uuid().nullable(),
  locked_until: z.string().nullable(),
  created_at: z.string(),
  lng: z.number(),
  lat: z.number(),
});
export type Submission = z.infer<typeof submissionSchema>;

const SELECT =
  'id, submitter_id, status, name, subcategory, description, attributes, sensitivity, source_kind, source_name, source_url, reviewer_feedback, reviewed_at, resulting_place_id, locked_by, locked_until, created_at, location';

function toSubmission(row: Record<string, unknown>): Submission | null {
  const loc = parseLocation(row.location);
  if (!loc) return null;
  const parsed = submissionSchema.safeParse({ ...row, ...loc });
  return parsed.success ? parsed.data : null;
}

export const submissionKeys = {
  mine: (userId: string | undefined) => ['submissions', 'mine', userId] as const,
  queue: (statuses: readonly SubmissionStatus[]) => ['submissions', 'queue', statuses.join(',')] as const,
  one: (id: string) => ['submissions', 'one', id] as const,
};

export function useMySubmissions() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: submissionKeys.mine(userId),
    enabled: userId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase()
        .from('place_submissions')
        .select(SELECT)
        .eq('submitter_id', userId ?? '')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []).map((r) => toSubmission(r as Record<string, unknown>)).filter((s): s is Submission => s !== null);
    },
  });
}

export function useSubmissionQueue(statuses: readonly SubmissionStatus[]) {
  return useQuery({
    queryKey: submissionKeys.queue(statuses),
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase()
        .from('place_submissions')
        .select(SELECT)
        .in('status', [...statuses])
        .order('created_at', { ascending: true })
        .limit(200);
      if (error) throw error;
      return (data ?? []).map((r) => toSubmission(r as Record<string, unknown>)).filter((s): s is Submission => s !== null);
    },
  });
}

export function useSubmission(id: string) {
  return useQuery({
    queryKey: submissionKeys.one(id),
    queryFn: async () => {
      const { data, error } = await requireSupabase().from('place_submissions').select(SELECT).eq('id', id).maybeSingle();
      if (error) throw error;
      return data ? toSubmission(data as Record<string, unknown>) : null;
    },
  });
}

export function useDuplicateCandidates(input: { lng: number; lat: number; subcategory: string; name: string } | null) {
  return useQuery({
    queryKey: ['duplicates', input],
    enabled: input !== null && input.subcategory !== '',
    staleTime: 60_000,
    queryFn: async () => {
      if (!input) return [];
      const { data, error } = await requireSupabase().rpc('find_duplicate_candidates', {
        p_lng: input.lng,
        p_lat: input.lat,
        p_subcategory: input.subcategory,
        p_name: input.name,
      });
      if (error) throw error;
      return data ?? [];
    },
  });
}

const rpcArgs = (v: PlaceCreateOutput) => ({
  p_name: v.name,
  p_subcategory: v.subcategory,
  p_extra_subcategories: v.extraSubcategories,
  p_lng: v.lng,
  p_lat: v.lat,
  p_source_kind: v.sourceKind,
  p_description: v.description,
  p_attributes: v.attributes,
  p_sensitivity: v.sensitivity,
  p_source_url: v.sourceUrl === '' ? undefined : v.sourceUrl,
});

export function useSubmitPlace() {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async ({ values, photos }: { values: PlaceCreateOutput; photos: PickedAsset[] }) => {
      if (!userId) throw new Error('not signed in');
      if (photos.length < 1) throw new Error('photo required');
      const uploaded = await uploadNewPlacePhotos(userId, photos);
      const { data, error } = await requireSupabase().rpc('suggest_place', { ...rpcArgs(values), p_photos: uploaded.photos });
      if (error) {
        await uploaded.cleanup();
        throw error;
      }
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['submissions'] }),
  });
}

export function useResubmitPlace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: PlaceCreateOutput }) => {
      const { error } = await requireSupabase().rpc('resubmit_place', { p_submission_id: id, ...rpcArgs(values) });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['submissions'] }),
  });
}

/** After "changes requested": remove some photos and/or add new ones (1-5 must remain; the server checks). */
export function useUpdateSubmissionPhotos() {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async ({ id, add, remove }: { id: string; add: PickedAsset[]; remove: string[] }) => {
      if (!userId) throw new Error('not signed in');
      const sb = requireSupabase();
      const uploaded = add.length > 0 ? await uploadNewPlacePhotos(userId, add) : null;
      const { data, error } = await sb.rpc('update_submission_photos', {
        p_submission_id: id,
        p_add: uploaded?.photos ?? [],
        p_remove: remove,
      });
      if (error) {
        await uploaded?.cleanup();
        throw error;
      }
      // The rows are gone; remove their files too (best effort).
      if (data && data.length > 0) await sb.storage.from('place-photos').remove(data);
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['photos', 'submission', v.id] }),
  });
}

export function useClaimSubmission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await requireSupabase().rpc('admin_claim_submission', { p_submission_id: id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['submissions'] }),
  });
}

export type ReviewAction = 'approve' | 'request_changes' | 'reject';

export function useReviewSubmission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action, feedback }: { id: string; action: ReviewAction; feedback?: string }) => {
      const { error } = await requireSupabase().rpc('admin_review_submission', {
        p_submission_id: id,
        p_action: action,
        p_feedback: feedback ?? undefined,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['submissions'] });
      await qc.invalidateQueries({ queryKey: placeKeys.all });
    },
  });
}

/** Usernames for admin screens (RPC returns nothing for non-admins). */
export function useUsernames(ids: readonly string[]) {
  const unique = [...new Set(ids)].sort();
  return useQuery({
    queryKey: ['usernames', unique.join(',')],
    enabled: unique.length > 0,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('admin_usernames', { p_ids: unique });
      if (error) throw error;
      return Object.fromEntries((data ?? []).map((r) => [r.id, r.username])) as Record<string, string>;
    },
  });
}
