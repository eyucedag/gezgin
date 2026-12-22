import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { requireSupabase } from '../../lib/supabase';
import type { MapPlacePoint } from '../map/bridge';
import { useAuthStore } from '../auth/authStore';
import { DAILY_BBOX_DEG, DAILY_COUNT, localDayKey, pickDailyPlaces } from '../places/daily';
import { usePlaceDetail, usePlacesInView, usePointArea } from '../places/api';
import type { Bbox } from '../places/geo';
import { useDailyPicksStore, type StoredPick } from './dailyPicksStore';

/** Name of one pick (each chip loads its own, from the same cache the place card uses). */
export function useDailyPickName(id: string): string | null {
  return usePlaceDetail(id).data?.name ?? null;
}

/** Places of the user's own district (the whole province when the district has too few) in a stable per-day order. */
function useCityCandidates(enabled: boolean, lat: number | null, lng: number | null, seed: string) {
  return useQuery({
    queryKey: ['places', 'daily', lat, lng, seed] as const,
    enabled: enabled && lat !== null && lng !== null,
    staleTime: 60 * 60_000,
    queryFn: async (): Promise<{ area: string | null; points: MapPlacePoint[] }> => {
      const { data, error } = await requireSupabase().rpc('daily_place_candidates', { p_lat: lat ?? 0, p_lng: lng ?? 0, p_seed: seed, p_limit: 40 });
      if (error) throw error;
      const rows = data ?? [];
      return { area: rows[0]?.area_key ?? null, points: rows.map((r) => ({ id: r.id, lng: r.lng, lat: r.lat, c: r.category, s: r.subcategory })) };
    },
  });
}

/**
 * Today's few places in the user's district (the province when the district has too few places; signed-in only),
 * never from "travel needs". The set is chosen once per day and kept on the phone, so it stays the same all day and
 * changes the next day (or when the user is in another district). When even the province has too few places, places
 * around the user fill the rest.
 */
export function useDailyPicks(location: { lat: number; lng: number } | null): StoredPick[] {
  const userId = useAuthStore((s) => s.session?.user.id) ?? null;
  const dayKey = localDayKey();
  const stored = useDailyPicksStore((s) => s);
  const lat = location ? Math.round(location.lat * 100) / 100 : null;
  const lng = location ? Math.round(location.lng * 100) / 100 : null;
  // Another district than the stored picks' one (known once the small area lookup answers) means choosing again.
  // Picks made for the whole province stay while the user is anywhere in that province.
  const area = usePointArea(lat ?? Number.NaN, lng ?? Number.NaN);
  const nowProvince = area.data?.province ?? null;
  const nowDistrict = nowProvince && area.data?.district ? `${nowProvince}/${area.data.district}` : null;
  const sameArea = stored.area === null || nowProvince === null || stored.area === nowProvince || stored.area === nowDistrict;
  const fresh = stored.userId === userId && stored.day === dayKey && stored.picks.length > 0 && sameArea;
  const active = !fresh && userId !== null && lat !== null && lng !== null;

  const city = useCityCandidates(active, lat, lng, `${dayKey}|${userId ?? ''}`);
  // Too few places in the area: places around the user are added.
  const cityShort = city.isSuccess && city.data.points.length < DAILY_COUNT;
  const bbox = useMemo<Bbox | null>(
    () => (active && cityShort && lat !== null && lng !== null ? [lng - DAILY_BBOX_DEG, lat - DAILY_BBOX_DEG, lng + DAILY_BBOX_DEG, lat + DAILY_BBOX_DEG] : null),
    [active, cityShort, lat, lng],
  );
  const around = usePlacesInView(bbox);

  const save = useDailyPicksStore((s) => s.save);
  useEffect(() => {
    if (!active || !userId || lat === null || lng === null) return;
    let chosen: MapPlacePoint[] = [];
    let areaKey: string | null = null;
    if (city.isSuccess && city.data.points.length >= DAILY_COUNT) {
      areaKey = city.data.area;
      chosen = pickDailyPlaces(city.data.points, { dayKey, userKey: userId, location: { lat, lng }, anywhere: true });
    } else if (cityShort && around.data && !around.isPlaceholderData) {
      // The area's own places always count; the rest is topped up from around the user (no duplicates).
      const own = (city.data?.points ?? []).slice(0, DAILY_COUNT);
      const seen = new Set(own.map((p) => p.id));
      areaKey = city.data?.area ?? null;
      const rest = pickDailyPlaces(
        around.data.filter((p) => !seen.has(p.id)),
        { dayKey, userKey: userId, location: { lat, lng }, count: DAILY_COUNT - own.length, anywhere: true },
      );
      chosen = [...own, ...rest];
    }
    if (chosen.length === 0) return;
    save(
      userId,
      dayKey,
      areaKey,
      chosen.map((p) => ({ id: p.id, lng: p.lng, lat: p.lat, category: p.c, subcategory: p.s })),
    );
  }, [active, userId, dayKey, lat, lng, city.isSuccess, city.data, cityShort, around.data, around.isPlaceholderData, save]);
  return fresh ? stored.picks : [];
}
