import type { EmergencyKind } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import type { Bbox } from '../places/geo';
import { useRoles } from '../places/api';

export type EmergencyPoint = { id: string; kind: EmergencyKind; name: string; phone: string | null; lng: number; lat: number };

/** The layer loads points only from this zoom on (a whole-country view would be thousands of dots). */
export const EMERGENCY_MIN_ZOOM = 9;

const keys = { all: ['emergency-points'] as const, bbox: (b: Bbox) => ['emergency-points', ...b] as const };

export function useEmergencyPoints(bbox: Bbox | null, enabled: boolean) {
  return useQuery({
    queryKey: bbox ? keys.bbox(bbox) : keys.all,
    enabled: enabled && bbox !== null,
    staleTime: 10 * 60_000,
    queryFn: async (): Promise<EmergencyPoint[]> => {
      const [w, s, e, n] = bbox ?? [0, 0, 0, 0];
      const { data, error } = await requireSupabase().rpc('emergency_points_in_bbox', { p_west: w, p_south: s, p_east: e, p_north: n });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Moderators and admins edit the emergency layer. */
export function useIsModerator(): boolean {
  const roles = useRoles().data ?? [];
  return roles.includes('admin') || roles.includes('moderator');
}

export function useSaveEmergencyPoint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { id: string | null; kind: EmergencyKind; name: string; phone: string; lng: number; lat: number }) => {
      // A new point has no id: the RPC takes null (generated types cannot express a nullable argument).
      const args = { p_id: v.id, p_kind: v.kind, p_name: v.name, p_phone: v.phone, p_lng: v.lng, p_lat: v.lat };
      const { data, error } = await requireSupabase().rpc('mod_save_emergency_point', args as typeof args & { p_id: string });
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useDeleteEmergencyPoint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await requireSupabase().rpc('mod_delete_emergency_point', { p_id: id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export const IMPORT_GROUPS = ['hospital', 'health_center', 'pharmacy', 'police', 'fire_station', 'afad'] as const;

/** Admin: import one group of points for Turkey from OpenStreetMap (Edge Function `emergency-import`). */
export function useImportEmergency() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (group: (typeof IMPORT_GROUPS)[number]) => {
      const { data, error } = await requireSupabase().functions.invoke('emergency-import', { body: { group } });
      if (error) throw error;
      return data as { found: number; saved: number };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}
