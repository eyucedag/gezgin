import { useEffect, useMemo } from 'react';
import { useAuthStore } from '../auth/authStore';
import { DAILY_BBOX_DEG, localDayKey, pickDailyPlaces } from '../places/daily';
import { usePlaceDetail, usePlacesInView } from '../places/api';
import type { Bbox } from '../places/geo';
import { useDailyPicksStore, type StoredPick } from './dailyPicksStore';

/** Name of one pick (each chip loads its own, from the same cache the place card uses). */
export function useDailyPickName(id: string): string | null {
  return usePlaceDetail(id).data?.name ?? null;
}

/**
 * Today's few places around the user (signed-in only). The set is chosen once per day and kept on the phone,
 * so it stays the same all day (even when the user moves) and changes the next day.
 */
export function useDailyPicks(location: { lat: number; lng: number } | null): StoredPick[] {
  const userId = useAuthStore((s) => s.session?.user.id) ?? null;
  const dayKey = localDayKey();
  const stored = useDailyPicksStore((s) => s);
  const fresh = stored.userId === userId && stored.day === dayKey && stored.picks.length > 0;
  const lat = location ? Math.round(location.lat * 100) / 100 : null;
  const lng = location ? Math.round(location.lng * 100) / 100 : null;
  const bbox = useMemo<Bbox | null>(
    () => (!fresh && userId && lat !== null && lng !== null ? [lng - DAILY_BBOX_DEG, lat - DAILY_BBOX_DEG, lng + DAILY_BBOX_DEG, lat + DAILY_BBOX_DEG] : null),
    [fresh, userId, lat, lng],
  );
  const points = usePlacesInView(bbox);
  const save = useDailyPicksStore((s) => s.save);
  useEffect(() => {
    if (fresh || !userId || lat === null || lng === null || !points.data || points.isPlaceholderData) return;
    const chosen = pickDailyPlaces(points.data, { dayKey, userKey: userId, location: { lat, lng } });
    if (chosen.length === 0) return;
    save(
      userId,
      dayKey,
      chosen.map((p) => ({ id: p.id, lng: p.lng, lat: p.lat, category: p.c, subcategory: p.s })),
    );
  }, [fresh, userId, dayKey, lat, lng, points.data, points.isPlaceholderData, save]);
  return fresh ? stored.picks : [];
}
