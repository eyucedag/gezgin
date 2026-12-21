import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { requireSupabase } from '../../lib/supabase';
import type { MapPlacePoint } from '../map/bridge';
import { useAuthStore } from '../auth/authStore';
import { DAILY_BBOX_DEG, localDayKey, pickDailyPlaces } from '../places/daily';
import { usePlaceDetail, usePlacesInView, usePointArea } from '../places/api';
import type { Bbox } from '../places/geo';
import { useDailyPicksStore, type StoredPick } from './dailyPicksStore';

/** Name of one pick (each chip loads its own, from the same cache the place card uses). */
export function useDailyPickName(id: string): string | null {
  return usePlaceDetail(id).data?.name ?? null;
}

/** Places of the user's own city (province) in a stable per-day order; empty outside known city boundaries. */
function useCityCandidates(enabled: boolean, lat: number | null, lng: number | null, seed: string) {
  return useQuery({
    queryKey: ['places', 'daily', lat, lng, seed] as const,
    enabled: enabled && lat !== null && lng !== null,
    staleTime: 60 * 60_000,
    queryFn: async (): Promise<{ province: string | null; points: MapPlacePoint[] }> => {
      const { data, error } = await requireSupabase().rpc('daily_place_candidates', { p_lat: lat ?? 0, p_lng: lng ?? 0, p_seed: seed, p_limit: 40 });
      if (error) throw error;
      const rows = data ?? [];
      return { province: rows[0]?.province ?? null, points: rows.map((r) => ({ id: r.id, lng: r.lng, lat: r.lat, c: r.category, s: r.subcategory })) };
    },
  });
}

/**
 * Today's few places in the user's city (signed-in only), never from "travel needs". The set is chosen once per
 * day and kept on the phone, so it stays the same all day and changes the next day (or when the user is in another
 * city). Outside known city boundaries it falls back to places around the user.
 */
export function useDailyPicks(location: { lat: number; lng: number } | null): StoredPick[] {
  const userId = useAuthStore((s) => s.session?.user.id) ?? null;
  const dayKey = localDayKey();
  const stored = useDailyPicksStore((s) => s);
  const lat = location ? Math.round(location.lat * 100) / 100 : null;
  const lng = location ? Math.round(location.lng * 100) / 100 : null;
  // Another city than the stored picks' one (known once the small area lookup answers) means choosing again.
  const area = usePointArea(lat ?? Number.NaN, lng ?? Number.NaN);
  const nowProvince = area.data?.province ?? null;
  const sameCity = stored.province === null || nowProvince === null || stored.province === nowProvince;
  const fresh = stored.userId === userId && stored.day === dayKey && stored.picks.length > 0 && sameCity;
  const active = !fresh && userId !== null && lat !== null && lng !== null;

  const city = useCityCandidates(active, lat, lng, `${dayKey}|${userId ?? ''}`);
  const cityEmpty = city.isSuccess && city.data.points.length === 0;
  const bbox = useMemo<Bbox | null>(
    () => (active && cityEmpty && lat !== null && lng !== null ? [lng - DAILY_BBOX_DEG, lat - DAILY_BBOX_DEG, lng + DAILY_BBOX_DEG, lat + DAILY_BBOX_DEG] : null),
    [active, cityEmpty, lat, lng],
  );
  const around = usePlacesInView(bbox);

  const save = useDailyPicksStore((s) => s.save);
  useEffect(() => {
    if (!active || !userId || lat === null || lng === null) return;
    let chosen: MapPlacePoint[] = [];
    let province: string | null = null;
    if (city.isSuccess && city.data.points.length > 0) {
      province = city.data.province;
      chosen = pickDailyPlaces(city.data.points, { dayKey, userKey: userId, location: { lat, lng }, anywhere: true });
    } else if (cityEmpty && around.data && !around.isPlaceholderData) {
      chosen = pickDailyPlaces(around.data, { dayKey, userKey: userId, location: { lat, lng } });
    }
    if (chosen.length === 0) return;
    save(
      userId,
      dayKey,
      province,
      chosen.map((p) => ({ id: p.id, lng: p.lng, lat: p.lat, category: p.c, subcategory: p.s })),
    );
  }, [active, userId, dayKey, lat, lng, city.isSuccess, city.data, cityEmpty, around.data, around.isPlaceholderData, save]);
  return fresh ? stored.picks : [];
}
