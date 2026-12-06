import { INTERACTION_LIMITS, type PlaceReportReason, type PlaceReportStatus } from '@gezgin/shared';
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type { Database } from '../../lib/database.types';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';
import { signThumbs } from '../photos/api';

export const interactionKeys = {
  mine: (placeId: string) => ['place-mine', placeId] as const,
  myList: (kind: MyListKind) => ['my-places', kind] as const,
  rating: (placeId: string) => ['place-rating', placeId] as const,
  reviews: (placeId: string) => ['place-reviews', placeId] as const,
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
        sb.from('place_reviews').select('rating, body, is_anonymous').eq('place_id', placeId).eq('user_id', userId ?? '').maybeSingle(),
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
        // Profile "visited" tab and travel statistics are computed from the same rows.
        ...(kind === 'visited' ? [qc.invalidateQueries({ queryKey: ['posts', 'visited'] }), qc.invalidateQueries({ queryKey: ['social', 'stats'] })] : []),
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
  rating: number;
  body: string;
  updatedAt: string;
  /** null when the reviewer chose to hide their name */
  author: string | null;
  isMine: boolean;
}

/** Reviews come from an RPC: reviewer ids never reach the client, anonymous reviews carry no name. */
export const REVIEW_PAGE_SIZE = 20;

/** Reviews, newest first, REVIEW_PAGE_SIZE at a time ("Daha fazla" loads the next page). */
export function usePlaceReviews(placeId: string) {
  return useInfiniteQuery({
    queryKey: interactionKeys.reviews(placeId),
    initialPageParam: null as { ts: string; id: string } | null,
    queryFn: async ({ pageParam }): Promise<ReviewItem[]> => {
      const args = { p_place_id: placeId, p_before_ts: pageParam?.ts, p_before_id: pageParam?.id, p_limit: REVIEW_PAGE_SIZE };
      const { data, error } = await requireSupabase().rpc('place_review_page', args);
      if (error) throw error;
      return (data ?? []).map((r) => ({ id: r.id, rating: r.rating, body: r.body, updatedAt: r.updated_at, author: r.author, isMine: r.is_mine }));
    },
    getNextPageParam: (last) => {
      const tail = last[last.length - 1];
      return last.length === REVIEW_PAGE_SIZE && tail ? { ts: tail.updatedAt, id: tail.id } : undefined;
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
    mutationFn: async ({ placeId, rating, body, anonymous }: { placeId: string; rating: number; body: string; anonymous: boolean }) => {
      const v = reviewSchema.parse({ rating, body });
      const { error } = await requireSupabase().rpc('upsert_review', {
        p_place_id: placeId,
        p_rating: v.rating,
        p_body: v.body,
        p_anonymous: anonymous,
      });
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
// Search (own places) and nearby
// ---------------------------------------------------------------------------
export interface PlaceHit {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  lng: number;
  lat: number;
  distance_m: number | null;
  rating_avg: number | null;
  rating_count: number;
  thumbUrl: string | null;
}

type HitRow = Omit<PlaceHit, 'thumbUrl' | 'rating_count'> & { thumb_path: string | null; rating_count: number | null };
async function withThumbs(rows: HitRow[]): Promise<PlaceHit[]> {
  const urls = await signThumbs(rows.flatMap((r) => (r.thumb_path ? [r.thumb_path] : [])));
  return rows.map(({ thumb_path, ...r }) => ({ ...r, rating_count: r.rating_count ?? 0, thumbUrl: thumb_path ? (urls.get(thumb_path) ?? null) : null }));
}

export type PlaceSort = 'relevance' | 'distance' | 'rating' | 'reviews';
/** Client-side ordering of search/nearby hits; ties keep the server order (relevance / distance). */
export function sortPlaceHits(hits: readonly PlaceHit[], sort: PlaceSort): PlaceHit[] {
  const indexed = hits.map((h, i) => ({ h, i }));
  const key = (h: PlaceHit): number => {
    if (sort === 'distance') return h.distance_m ?? Number.POSITIVE_INFINITY;
    if (sort === 'rating') return h.rating_count > 0 && h.rating_avg !== null ? -h.rating_avg : Number.POSITIVE_INFINITY;
    if (sort === 'reviews') return -h.rating_count;
    return 0;
  };
  return indexed.sort((a, b) => key(a.h) - key(b.h) || (sort === 'rating' ? b.h.rating_count - a.h.rating_count : 0) || a.i - b.i).map((x) => x.h);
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
      return withThumbs(data ?? []);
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
      return withThumbs(data ?? []);
    },
  });
}
