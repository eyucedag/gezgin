import { PLACE_PRICE_KINDS, type PlaceCreateOutput, type PlacePriceKind } from '@gezgin/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';
import type { MapPlacePoint } from '../map/bridge';
import type { Bbox } from './geo';
import type { PickedAsset } from '../media/pickImage';
import { uploadNewPlacePhotos } from '../photos/api';

export const placeKeys = {
  all: ['places'] as const,
  view: (bbox: Bbox | null) => ['places', 'view', bbox] as const,
  detail: (id: string | null) => ['places', 'detail', id] as const,
};

export function usePlacesInView(bbox: Bbox | null) {
  return useQuery({
    queryKey: placeKeys.view(bbox),
    enabled: bbox !== null,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<MapPlacePoint[]> => {
      if (!bbox) return [];
      const [w, s, e, n] = bbox;
      const { data, error } = await requireSupabase().rpc('places_in_view', { min_lng: w, min_lat: s, max_lng: e, max_lat: n });
      if (error) throw error;
      return (data ?? []).map((p) => ({ id: p.id, lng: p.lng, lat: p.lat, c: p.category, s: p.subcategory, t: p.origin === 'traveler', ...(p.extra_subcategories?.length ? { x: p.extra_subcategories } : {}) }));
    },
  });
}

/** Province and district names of a point (own database, no outside service); null while loading or outside known boundaries. */
export function usePointArea(lat: number, lng: number) {
  return useQuery({
    queryKey: ['places', 'area', Math.round(lat * 1e4), Math.round(lng * 1e4)] as const,
    enabled: Number.isFinite(lat) && Number.isFinite(lng),
    staleTime: 60 * 60_000,
    queryFn: async (): Promise<{ province: string | null; district: string | null }> => {
      const { data, error } = await requireSupabase().rpc('point_area', { p_lat: lat, p_lng: lng });
      if (error) throw error;
      const row = data?.[0];
      return { province: row?.province ?? null, district: row?.district ?? null };
    },
  });
}

/** Amenities of places in view; fetched only while an amenity filter is active (signed-in users). */
export function usePlaceAmenitiesInView(bbox: Bbox | null, enabled: boolean) {
  return useQuery({
    queryKey: ['places', 'amenities', bbox] as const,
    enabled: enabled && bbox !== null,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Map<string, string[]>> => {
      if (!bbox) return new Map();
      const [w, s, e, n] = bbox;
      const { data, error } = await requireSupabase().rpc('place_amenities_in_view', { min_lng: w, min_lat: s, max_lng: e, max_lat: n });
      if (error) throw error;
      return new Map((data ?? []).map((r) => [r.id, r.amenities]));
    },
  });
}

/** Server JSON is validated before use. */
export const placeDetailSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  subcategory: z.string(),
  extra_subcategories: z.array(z.string()).default([]),
  lng: z.number(),
  lat: z.number(),
  approximate: z.boolean(),
  address: z.string().nullable(),
  origin: z.string(),
  attributes: z.record(z.string(), z.union([z.string(), z.boolean()])),
  verification_level: z.enum(['official', 'moderator', 'community', 'unverified']),
  last_verified_at: z.string().nullable(),
  created_at: z.string(),
  has_official_source: z.boolean(),
  sources: z.array(z.object({ kind: z.string(), name: z.string().nullable(), url: z.string().nullable() })),
  // Practical info (admins only) and the "I was here today: open / closed" summary.
  opening_hours: z.string().nullable().optional(),
  season_months: z.array(z.number().int().min(1).max(12)).nullable().optional(),
  price_kind: z.enum(PLACE_PRICE_KINDS).nullable().optional(),
  price_note: z.string().nullable().optional(),
  info_updated_at: z.string().nullable().optional(),
  last_open_at: z.string().nullable().optional(),
  open_confirmations: z.number().int().optional(),
  closed_reports: z.number().int().optional(),
  my_check_today: z.boolean().nullable().optional(),
});
export type PlaceDetail = z.infer<typeof placeDetailSchema>;

export function usePlaceDetail(id: string | null) {
  return useQuery({
    queryKey: placeKeys.detail(id),
    enabled: id !== null,
    staleTime: 10 * 60_000,
    queryFn: async (): Promise<PlaceDetail | null> => {
      const { data, error } = await requireSupabase().rpc('place_detail', { place_id: id ?? '' });
      if (error) throw error;
      if (data === null) return null;
      return placeDetailSchema.parse(data);
    },
  });
}

export function useRoles() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: ['roles', userId],
    enabled: userId !== undefined,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().from('user_roles').select('role').eq('user_id', userId ?? '');
      if (error) throw error;
      return (data ?? []).map((r) => r.role);
    },
  });
}

/** Has the admin role (whether or not this session passed two-step verification): shows the way to Yönetim. */
export function useHasAdminRole(): boolean {
  return useRoles().data?.includes('admin') ?? false;
}

/** Moderators and admins (alerts, moderation). */
export function useIsModerator(): boolean {
  const roles = useRoles().data ?? [];
  return roles.includes('admin') || roles.includes('moderator');
}

/** Admin role. */
export function useIsAdmin(): boolean {
  return useRoles().data?.includes('admin') ?? false;
}

export function useCreatePlace() {
  const qc = useQueryClient();
  const userId = useAuthStore((s) => s.session?.user.id);
  return useMutation({
    mutationFn: async ({ values: v, photos }: { values: PlaceCreateOutput; photos: PickedAsset[] }) => {
      if (!userId) throw new Error('not signed in');
      if (photos.length < 1) throw new Error('photo required');
      const uploaded = await uploadNewPlacePhotos(userId, photos);
      const { data, error } = await requireSupabase().rpc('admin_add_place', {
        p_photos: uploaded.photos,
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
      if (error) {
        await uploaded.cleanup();
        throw error;
      }
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: placeKeys.all }),
  });
}

/** "Bugün buradaydım: açık / kapanmış" — one answer per person per day; shown at once. */
export function useConfirmPlaceStatus(placeId: string) {
  const qc = useQueryClient();
  const key = placeKeys.detail(placeId);
  return useMutation({
    mutationFn: async (open: boolean) => {
      const { error } = await requireSupabase().rpc('confirm_place_status', { p_place_id: placeId, p_open: open });
      if (error) throw error;
    },
    onMutate: async (open) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<PlaceDetail | null>(key);
      if (previous) {
        const was = previous.my_check_today;
        const opens = (previous.open_confirmations ?? 0) + (open ? 1 : 0) - (was === true ? 1 : 0);
        const closed = (previous.closed_reports ?? 0) + (open ? 0 : 1) - (was === false ? 1 : 0);
        const next: PlaceDetail = {
          ...previous,
          my_check_today: open,
          open_confirmations: opens,
          closed_reports: closed,
          last_open_at: open ? new Date().toISOString() : (previous.last_open_at ?? null),
        };
        qc.setQueryData(key, next);
      }
      return { previous };
    },
    onError: (_e, _open, ctx) => {
      if (ctx?.previous) qc.setQueryData(key, ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
}

export interface PlaceInfoInput {
  openingHours: string;
  seasonMonths: number[];
  priceKind: PlacePriceKind | null;
  priceNote: string;
}

/** Admins only: opening hours, season and price. */
export function useSetPlaceInfo(placeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: PlaceInfoInput) => {
      const { error } = await requireSupabase().rpc('admin_set_place_info', {
        p_place_id: placeId,
        p_opening_hours: v.openingHours,
        p_season_months: v.seasonMonths,
        // null clears the price; the generated type does not mark the argument nullable.
        p_price_kind: v.priceKind as PlacePriceKind,
        p_price_note: v.priceNote,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: placeKeys.detail(placeId) }),
  });
}

export function useArchivePlace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await requireSupabase().rpc('admin_archive_place', { place_id: id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: placeKeys.all }),
  });
}
