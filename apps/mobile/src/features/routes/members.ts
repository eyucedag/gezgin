import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';
import { routeKeys } from './api';

export type RoutePerson = { user_id: string; username: string; display_name: string; avatar_path: string | null; role: 'owner' | 'accepted' | 'invited' };

const keys = {
  people: (id: string) => ['route-people', id] as const,
  invites: ['route-invites'] as const,
};

export function useRoutePeople(routeId: string, enabled = true) {
  return useQuery({
    queryKey: keys.people(routeId),
    enabled,
    queryFn: async (): Promise<RoutePerson[]> => {
      const { data, error } = await requireSupabase().rpc('route_people', { p_route: routeId });
      if (error) throw error;
      return (data ?? []) as RoutePerson[];
    },
  });
}

export function useMyRouteInvites() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.invites,
    enabled: userId !== undefined,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_route_invites');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useRouteMemberActions(routeId: string) {
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: keys.people(routeId) });
    void qc.invalidateQueries({ queryKey: keys.invites });
    void qc.invalidateQueries({ queryKey: routeKeys.all });
  };
  const invite = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await requireSupabase().rpc('invite_to_route', { p_route: routeId, p_user: userId });
      if (error) throw error;
    },
    onSettled: refresh,
  });
  const respond = useMutation({
    mutationFn: async (accept: boolean) => {
      const { error } = await requireSupabase().rpc('respond_route_invite', { p_route: routeId, p_accept: accept });
      if (error) throw error;
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await requireSupabase().rpc('remove_route_member', { p_route: routeId, p_user: userId });
      if (error) throw error;
    },
    onSettled: refresh,
  });
  return { invite, respond, remove };
}

/** While a route is open: changes by the other editors refresh it at once (Supabase Realtime, RLS applies). */
export function useRouteRealtime(routeId: string) {
  const qc = useQueryClient();
  useEffect(() => {
    const sb = requireSupabase();
    const refresh = (key: readonly unknown[]) => () => void qc.invalidateQueries({ queryKey: key });
    // Realtime cannot filter DELETE events; the delete RPCs touch the route, so a route change refreshes everything.
    const refreshAll = () => {
      refresh(routeKeys.all)();
      refresh(['route-checklist', routeId])();
      refresh(['route-budget', routeId])();
    };
    const channel = sb
      .channel(`route:${routeId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'routes', filter: `id=eq.${routeId}` }, refreshAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'route_stops', filter: `route_id=eq.${routeId}` }, refresh(routeKeys.all))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'route_checklist_items', filter: `route_id=eq.${routeId}` }, refresh(['route-checklist', routeId]))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'route_budget_items', filter: `route_id=eq.${routeId}` }, refresh(['route-budget', routeId]))
      .subscribe();
    return () => {
      void sb.removeChannel(channel);
    };
  }, [routeId, qc]);
}

/** Leave a route someone shared with me (from the routes list). The route stays for its owner and other members. */
export function useLeaveRoute() {
  const qc = useQueryClient();
  const me = useAuthStore((st) => st.session?.user.id);
  return useMutation({
    mutationFn: async (routeId: string) => {
      if (!me) throw new Error('not signed in');
      const { error } = await requireSupabase().rpc('remove_route_member', { p_route: routeId, p_user: me });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: routeKeys.all }),
  });
}

/** The owner hands the route to an accepted member and leaves it. */
export function useTransferRouteOwner(routeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await requireSupabase().rpc('transfer_route_owner', { p_route: routeId, p_user: userId });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: routeKeys.all }),
  });
}
