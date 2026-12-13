import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

export const journeyKeys = { all: ['journeys'] as const, list: ['journeys', 'list'] as const, track: (id: string) => ['journeys', 'track', id] as const };

export interface JourneyRow {
  id: string;
  route_id: string | null;
  route_title: string | null;
  status: string;
  keep_track: boolean;
  started_at: string;
  finished_at: string | null;
  distance_m: number;
  moving_s: number;
  ascent_m: number;
  descent_m: number;
  stops_passed: number;
}

/** My journeys from the server (finished ones and ones still being uploaded). */
export function useMyJourneys() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: journeyKeys.list,
    enabled: userId !== undefined,
    queryFn: async (): Promise<JourneyRow[]> => {
      const { data, error } = await requireSupabase()
        .from('journeys')
        .select('id, route_id, status, keep_track, started_at, finished_at, distance_m, moving_s, ascent_m, descent_m, stops_passed, routes(title)')
        .order('started_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []).map(({ routes, ...j }) => ({ ...j, route_title: routes?.title ?? null }));
    },
  });
}

export function useJourneyTrack(id: string | undefined) {
  return useQuery({
    queryKey: journeyKeys.track(id ?? ''),
    enabled: !!id,
    queryFn: async (): Promise<[number, number][]> => {
      const { data, error } = await requireSupabase().from('journey_points').select('lng, lat').eq('journey_id', id ?? '').order('seq').limit(20000);
      if (error) throw error;
      return (data ?? []).map((p) => [p.lng, p.lat]);
    },
  });
}

export function useDeleteJourney() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, trackOnly }: { id: string; trackOnly: boolean }) => {
      const { error } = await requireSupabase().rpc('delete_journey', { p_id: id, p_track_only: trackOnly });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: journeyKeys.all }),
  });
}
