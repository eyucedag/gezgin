import { useQuery } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';
import { useJourneys } from '../journeys/store';

/** Routes I take part in on which someone has an unfinished journey (plus my own local one, even before it syncs). */
export function useActiveRouteIds(): ReadonlySet<string> {
  const userId = useAuthStore((s) => s.session?.user.id);
  const local = useJourneys((s) => (s.active && s.active.status !== 'finished' ? s.active.routeId : null));
  const q = useQuery({
    queryKey: ['routes', 'active-ids'],
    enabled: userId !== undefined,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_active_route_ids');
      if (error) throw error;
      return (data ?? []) as string[];
    },
  });
  const ids = new Set(q.data ?? []);
  if (local) ids.add(local);
  return ids;
}

/** While I am on a route journey: the others on it with their latest position (refreshed every 20 s). */
export function useRouteLiveLocations() {
  const routeId = useJourneys((s) => (s.active && s.active.status !== 'finished' ? s.active.routeId : null));
  return useQuery({
    queryKey: ['routes', 'live', routeId],
    enabled: routeId !== null,
    refetchInterval: 20_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('route_live_locations', { p_route: routeId ?? '' });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Whether I am on a route journey now (my position is then sent to the others on it). */
export function useOnRouteJourney(): boolean {
  return useJourneys((s) => !!s.active && s.active.status === 'active' && s.active.routeId !== null);
}
