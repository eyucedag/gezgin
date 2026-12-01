import type { PlaceCreateOutput } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type { Database } from '../../lib/database.types';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';
import { placeKeys } from '../places/api';

export type SubmissionStatus = Database['public']['Enums']['submission_status'];

/** Submission as the app uses it (location decoded from the RPC/view columns). */
export const submissionSchema = z.object({
  id: z.uuid(),
  submitter_id: z.uuid().nullable(),
  status: z.enum(['pending_review', 'in_review', 'changes_requested', 'approved', 'rejected', 'archived']),
  name: z.string(),
  subcategory: z.string(),
  description: z.string(),
  attributes: z.record(z.string(), z.union([z.string(), z.boolean()])),
  sensitivity: z.enum(['public', 'approximate', 'restricted']),
  source_kind: z.string(),
  source_name: z.string(),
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

/** Decodes a hex (E)WKB point — the format PostgREST returns for geography columns. */
export function parseEwkbPoint(hex: string): { lng: number; lat: number } | null {
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length < 42) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  const view = new DataView(bytes.buffer);
  const little = view.getUint8(0) === 1;
  const type = view.getUint32(1, little);
  if ((type & 0xff) !== 1) return null; // not a point
  const offset = 5 + (type & 0x20000000 ? 4 : 0); // optional SRID
  if (bytes.length < offset + 16) return null;
  const lng = view.getFloat64(offset, little);
  const lat = view.getFloat64(offset + 8, little);
  return Number.isFinite(lng) && Number.isFinite(lat) ? { lng, lat } : null;
}

/** Accepts hex EWKB (PostgREST default), GeoJSON or "POINT(lng lat)". */
export function parseLocation(loc: unknown): { lng: number; lat: number } | null {
  if (loc && typeof loc === 'object' && 'coordinates' in loc) {
    const c = (loc as { coordinates: unknown }).coordinates;
    if (Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number') return { lng: c[0], lat: c[1] };
  }
  if (typeof loc === 'string') {
    const m = loc.match(/POINT\(([-\d.]+) ([-\d.]+)\)/);
    if (m) return { lng: Number(m[1]), lat: Number(m[2]) };
    return parseEwkbPoint(loc);
  }
  return null;
}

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
  p_lng: v.lng,
  p_lat: v.lat,
  p_source_name: v.sourceName,
  p_source_kind: v.sourceKind,
  p_description: v.description,
  p_attributes: v.attributes,
  p_sensitivity: v.sensitivity,
  p_source_url: v.sourceUrl === '' ? undefined : v.sourceUrl,
});

export function useSubmitPlace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: PlaceCreateOutput) => {
      const { data, error } = await requireSupabase().rpc('submit_place', rpcArgs(v));
      if (error) throw error;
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
