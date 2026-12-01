import { INTERACTION_LIMITS, type PlaceCondition, type PlaceReportReason, type PlaceReportStatus } from '@gezgin/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type { Database } from '../../lib/database.types';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

export const interactionKeys = {
  mine: (placeId: string) => ['place-mine', placeId] as const,
  myList: (kind: MyListKind) => ['my-places', kind] as const,
  rating: (placeId: string) => ['place-rating', placeId] as const,
  reviews: (placeId: string) => ['place-reviews', placeId] as const,
  conditions: (placeId: string) => ['place-conditions', placeId] as const,
  reports: ['place-reports'] as const,
};

const useUserId = () => useAuthStore((s) => s.session?.user.id);

// ---------------------------------------------------------------------------
// Saved / visited (private rows owned by the user, RLS-protected)
// ---------------------------------------------------------------------------
export function useMyPlaceState(placeId: string) {
  const userId = useUserId();
  return useQuery({
    queryKey: interactionKeys.mine(placeId),
    enabled: userId !== undefined,
    queryFn: async () => {
      const sb = requireSupabase();
      const [saved, visited, review] = await Promise.all([
        sb.from('saved_places').select('place_id').eq('place_id', placeId).maybeSingle(),
        sb.from('visited_places').select('place_id').eq('place_id', placeId).maybeSingle(),
        sb.from('place_reviews').select('rating, body').eq('place_id', placeId).eq('user_id', userId ?? '').maybeSingle(),
      ]);
      if (saved.error) throw saved.error;
      if (visited.error) throw visited.error;
      if (review.error) throw review.error;
      return { saved: saved.data !== null, visited: visited.data !== null, review: review.data };
    },
  });
}

export type MyListKind = 'saved' | 'visited';

export function useToggleMyPlace(kind: MyListKind) {
  const userId = useUserId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ placeId, on }: { placeId: string; on: boolean }) => {
      if (!userId) throw new Error('not signed in');
      const table = kind === 'saved' ? 'saved_places' : 'visited_places';
      const sb = requireSupabase();
      const { error } = on
        ? await sb.from(table).upsert({ user_id: userId, place_id: placeId }, { onConflict: 'user_id,place_id', ignoreDuplicates: true })
        : await sb.from(table).delete().eq('user_id', userId).eq('place_id', placeId);
      if (error) throw error;
    },
    onSuccess: (_, { placeId }) =>
      Promise.all([
        qc.invalidateQueries({ queryKey: interactionKeys.mine(placeId) }),
        qc.invalidateQueries({ queryKey: interactionKeys.myList(kind) }),
      ]),
  });
}

export interface MyPlaceItem {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  lng: number;
  lat: number;
  at: string;
}

/** Saved or visited places that are still visible on the map (newest first). */
export function useMyPlaces(kind: MyListKind) {
  const userId = useUserId();
  return useQuery({
    queryKey: interactionKeys.myList(kind),
    enabled: userId !== undefined,
    queryFn: async (): Promise<MyPlaceItem[]> => {
      const sb = requireSupabase();
      const rows =
        kind === 'saved'
          ? await sb.from('saved_places').select('place_id, created_at').order('created_at', { ascending: false }).limit(500)
          : await sb.from('visited_places').select('place_id, created_at').order('created_at', { ascending: false }).limit(500);
      if (rows.error) throw rows.error;
      const ids = (rows.data ?? []).map((r) => r.place_id);
      if (ids.length === 0) return [];
      const { data, error } = await sb.rpc('places_by_ids', { p_ids: ids });
      if (error) throw error;
      const byId = new Map((data ?? []).map((p) => [p.id, p]));
      return (rows.data ?? []).flatMap((r) => {
        const p = byId.get(r.place_id);
        return p ? [{ id: p.id, name: p.name, category: p.category, subcategory: p.subcategory, lng: p.lng, lat: p.lat, at: r.created_at }] : [];
      });
    },
  });
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------
export function usePlaceRating(placeId: string) {
  return useQuery({
    queryKey: interactionKeys.rating(placeId),
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('place_rating', { p_place_id: placeId });
      if (error) throw error;
      const row = data?.[0];
      return { avg: row?.rating_avg ?? null, count: row?.rating_count ?? 0 };
    },
  });
}

export interface ReviewItem {
  id: string;
  userId: string;
  rating: number;
  body: string;
  updatedAt: string;
  author: string | null;
}

export function usePlaceReviews(placeId: string) {
  return useQuery({
    queryKey: interactionKeys.reviews(placeId),
    queryFn: async (): Promise<ReviewItem[]> => {
      const sb = requireSupabase();
      const { data, error } = await sb
        .from('place_reviews')
        .select('id, user_id, rating, body, updated_at')
        .eq('place_id', placeId)
        .eq('status', 'published')
        .order('updated_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      const rows = data ?? [];
      const ids = [...new Set(rows.map((r) => r.user_id))];
      const authors = ids.length > 0 ? await sb.rpc('review_authors', { p_ids: ids }) : { data: [], error: null };
      if (authors.error) throw authors.error;
      const names = new Map((authors.data ?? []).map((a) => [a.id, a.display_name || a.username]));
      return rows.map((r) => ({ id: r.id, userId: r.user_id, rating: r.rating, body: r.body, updatedAt: r.updated_at, author: names.get(r.user_id) ?? null }));
    },
  });
}

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().max(INTERACTION_LIMITS.reviewBodyMax),
});

function useInvalidateReviews() {
  const qc = useQueryClient();
  return (placeId: string) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: interactionKeys.reviews(placeId) }),
      qc.invalidateQueries({ queryKey: interactionKeys.rating(placeId) }),
      qc.invalidateQueries({ queryKey: interactionKeys.mine(placeId) }),
    ]);
}

export function useUpsertReview() {
  const invalidate = useInvalidateReviews();
  return useMutation({
    mutationFn: async ({ placeId, rating, body }: { placeId: string; rating: number; body: string }) => {
      const v = reviewSchema.parse({ rating, body });
      const { error } = await requireSupabase().rpc('upsert_review', { p_place_id: placeId, p_rating: v.rating, p_body: v.body });
      if (error) throw error;
    },
    onSuccess: (_, { placeId }) => invalidate(placeId),
  });
}

export function useDeleteReview() {
  const invalidate = useInvalidateReviews();
  return useMutation({
    mutationFn: async (placeId: string) => {
      const { error } = await requireSupabase().rpc('delete_my_review', { p_place_id: placeId });
      if (error) throw error;
    },
    onSuccess: (_, placeId) => invalidate(placeId),
  });
}

// ---------------------------------------------------------------------------
// Condition reports (active 14 days)
// ---------------------------------------------------------------------------
export type ConditionRow = Pick<Database['public']['Tables']['place_condition_reports']['Row'], 'id' | 'condition' | 'note' | 'observed_at'>;

export function usePlaceConditions(placeId: string) {
  return useQuery({
    queryKey: interactionKeys.conditions(placeId),
    queryFn: async (): Promise<ConditionRow[]> => {
      const { data, error } = await requireSupabase()
        .from('place_condition_reports')
        .select('id, condition, note, observed_at')
        .eq('place_id', placeId)
        .gt('expires_at', new Date().toISOString())
        .order('observed_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useReportCondition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ placeId, condition, note }: { placeId: string; condition: PlaceCondition; note: string }) => {
      const { error } = await requireSupabase().rpc('report_condition', {
        p_place_id: placeId,
        p_condition: condition,
        p_note: note.trim().slice(0, INTERACTION_LIMITS.conditionNoteMax) || undefined,
      });
      if (error) throw error;
    },
    onSuccess: (_, { placeId }) => qc.invalidateQueries({ queryKey: interactionKeys.conditions(placeId) }),
  });
}

// ---------------------------------------------------------------------------
// Wrong-info reports → admins
// ---------------------------------------------------------------------------
export function useReportPlace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ placeId, reason, details }: { placeId: string; reason: PlaceReportReason; details: string }) => {
      const { error } = await requireSupabase().rpc('report_place', {
        p_place_id: placeId,
        p_reason: reason,
        p_details: details.trim().slice(0, INTERACTION_LIMITS.reportDetailsMax) || undefined,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: interactionKeys.reports }),
  });
}

export type PlaceReportRow = Database['public']['Tables']['place_reports']['Row'] & { place_name: string | null };

export function usePlaceReports(status: PlaceReportStatus | 'all') {
  return useQuery({
    queryKey: [...interactionKeys.reports, 'list', status],
    refetchInterval: 60_000,
    queryFn: async (): Promise<PlaceReportRow[]> => {
      let q = requireSupabase().from('place_reports').select('*, places(name)').order('created_at', { ascending: false }).limit(200);
      if (status !== 'all') q = q.eq('status', status);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []).map(({ places, ...r }) => ({ ...r, place_name: places?.name ?? null }));
    },
  });
}

export function usePlaceReport(id: string) {
  return useQuery({
    queryKey: [...interactionKeys.reports, 'one', id],
    queryFn: async (): Promise<PlaceReportRow | null> => {
      const { data, error } = await requireSupabase().from('place_reports').select('*, places(name)').eq('id', id).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const { places, ...r } = data;
      return { ...r, place_name: places?.name ?? null };
    },
  });
}

export function useSetPlaceReportStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: PlaceReportStatus }) => {
      const { error } = await requireSupabase().rpc('admin_set_place_report_status', { p_report_id: id, p_status: status });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: interactionKeys.reports }),
  });
}

// ---------------------------------------------------------------------------
// Search (own places + regions via the geocode Edge Function) and nearby
// ---------------------------------------------------------------------------
export interface PlaceHit {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  lng: number;
  lat: number;
  distance_m: number | null;
}

export function useSearchPlaces(query: string, near: { lng: number; lat: number } | null) {
  const q = query.trim();
  return useQuery({
    queryKey: ['search', 'places', q, near?.lng.toFixed(2), near?.lat.toFixed(2)],
    enabled: q.length >= INTERACTION_LIMITS.searchQueryMin,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    queryFn: async (): Promise<PlaceHit[]> => {
      const { data, error } = await requireSupabase().rpc('search_places', {
        p_query: q.slice(0, INTERACTION_LIMITS.searchQueryMax),
        p_lng: near?.lng,
        p_lat: near?.lat,
        p_limit: 20,
      });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export const regionHitSchema = z.object({
  name: z.string().min(1).max(120),
  kind: z.string().max(120).nullable(),
  context: z.string().max(400).nullable(),
  lng: z.number().min(-180).max(180),
  lat: z.number().min(-90).max(90),
  extent: z.tuple([z.number(), z.number(), z.number(), z.number()]).nullable(),
});
export type RegionHit = z.infer<typeof regionHitSchema>;
const geocodeResponseSchema = z.object({ results: z.array(regionHitSchema).max(20) });

export function useSearchRegions(query: string, near: { lng: number; lat: number } | null) {
  const q = query.trim();
  return useQuery({
    queryKey: ['search', 'regions', q, near?.lng.toFixed(1), near?.lat.toFixed(1)],
    enabled: q.length >= INTERACTION_LIMITS.searchQueryMin,
    placeholderData: keepPreviousData,
    staleTime: 10 * 60_000,
    retry: 1,
    queryFn: async (): Promise<RegionHit[]> => {
      const { data, error } = await requireSupabase().functions.invoke('geocode', {
        body: { q: q.slice(0, INTERACTION_LIMITS.searchQueryMax), lng: near?.lng, lat: near?.lat },
      });
      if (error) throw error;
      return geocodeResponseSchema.parse(data).results;
    },
  });
}

export function useNearbyPlaces(near: { lng: number; lat: number } | null) {
  return useQuery({
    queryKey: ['nearby', near?.lng.toFixed(3), near?.lat.toFixed(3)],
    enabled: near !== null,
    staleTime: 2 * 60_000,
    queryFn: async (): Promise<PlaceHit[]> => {
      if (!near) return [];
      const { data, error } = await requireSupabase().rpc('nearby_places', { p_lng: near.lng, p_lat: near.lat, p_limit: 30 });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Zoom level that roughly fits a Photon extent ([west, north, east, south]); falls back by place kind. */
export function regionZoom(hit: Pick<RegionHit, 'extent' | 'kind'>): number {
  if (hit.extent) {
    const [w, n, e, s] = hit.extent;
    const span = Math.max(Math.abs(e - w), Math.abs(n - s), 0.001);
    return Math.max(3, Math.min(15, Math.round(Math.log2(360 / span))));
  }
  switch (hit.kind) {
    case 'country':
      return 5;
    case 'state':
    case 'province':
    case 'region':
      return 7;
    case 'city':
    case 'county':
      return 10;
    case 'town':
    case 'island':
      return 12;
    default:
      return 13;
  }
}
