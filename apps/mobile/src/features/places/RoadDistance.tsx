import { useQuery } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Text } from '../../components/ui';
import { requireSupabase } from '../../lib/supabase';
import { useIsGuest } from '../auth/authStore';
import { distanceMeters, formatDistance } from './geo';

const responseSchema = z.object({
  route: z.object({ distanceM: z.number().nonnegative(), durationS: z.number().nonnegative() }).nullable(),
});

type Pt = { lat: number; lng: number };

/** Road distance by car (OpenRouteService via our `road-distance` function); one request per card, cached. */
export function useRoadDistance(from: Pt | null, to: Pt) {
  // ~100 m cache cells for the start so small GPS drift does not refetch.
  const fromKey = from ? `${from.lat.toFixed(3)},${from.lng.toFixed(3)}` : null;
  return useQuery({
    queryKey: ['roadDistance', fromKey, to.lat, to.lng],
    enabled: from !== null,
    staleTime: 30 * 60_000,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await requireSupabase().functions.invoke('road-distance', { body: { from, to, profile: 'car' } });
      if (error) throw error;
      return responseSchema.parse(data).route;
    },
  });
}

export function formatDuration(seconds: number, tr: TFunction) {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return tr('roadDistance.minutes', { m: mins });
  return tr('roadDistance.hours', { h: Math.floor(mins / 60), m: mins % 60 });
}

/** "Yol: 47 km · ~52 dk (kuş uçuşu 31 km)" — falls back to straight-line only. */
export function RoadDistance({ from, to }: { from: Pt | null; to: Pt }) {
  const { t: tr, i18n } = useTranslation();
  const guest = useIsGuest();
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;
  const road = useRoadDistance(guest ? null : from, to);
  if (!from) return null;
  const straight = formatDistance(distanceMeters(from, to), locale);
  if (road.data) {
    return (
      <Text tone="secondary">
        {tr('roadDistance.road', { distance: formatDistance(road.data.distanceM, locale), duration: formatDuration(road.data.durationS, tr), straight })}
      </Text>
    );
  }
  return (
    <Text tone="secondary">
      {tr('roadDistance.straight', { distance: straight })}
      {road.isFetching ? ` · ${tr('roadDistance.loading')}` : road.isSuccess && road.data === null ? ` · ${tr('roadDistance.noRoad')}` : ''}
    </Text>
  );
}
