import type { PlaceCreateOutput } from '@gezgin/shared';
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
      return (data ?? []).map((p) => ({ id: p.id, lng: p.lng, lat: p.lat, c: p.category, s: p.subcategory, t: p.origin === 'traveler' }));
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
