import type { AlertSeverity } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { requireSupabase } from '../../lib/supabase';
import type { Bbox } from '../places/geo';

export type AreaAlert = {
  id: string;
  title: string;
  body: string;
  severity: AlertSeverity;
  ends_at: string;
  area_label: string | null;
  at_me: boolean;
  province_codes: string[] | null;
  lng: number | null;
  lat: number | null;
  radius_km: number | null;
};

const keys = { all: ['area-alerts'] as const };

/** Active alerts covering my position and / or the visible map area (refreshed every 5 minutes). */
export function useAreaAlerts(me: { lng: number; lat: number } | null, bbox: Bbox | null) {
  // Rounded position (~1 km) so small movements do not refetch.
  const pos = me ? [Math.round(me.lng * 100) / 100, Math.round(me.lat * 100) / 100] : null;
  return useQuery({
    queryKey: [...keys.all, pos, bbox],
    enabled: pos !== null || bbox !== null,
    staleTime: 5 * 60_000,
    refetchInterval: 5 * 60_000,
    queryFn: async (): Promise<AreaAlert[]> => {
      const { data, error } = await requireSupabase().rpc('area_alerts_for', {
        ...(pos ? { p_lng: pos[0], p_lat: pos[1] } : {}),
        ...(bbox ? { p_west: bbox[0], p_south: bbox[1], p_east: bbox[2], p_north: bbox[3] } : {}),
      });
      if (error) throw error;
      return (data ?? []) as AreaAlert[];
    },
  });
}

export function useProvinces() {
  return useQuery({
    queryKey: ['provinces'],
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('province_list');
      if (error) throw error;
      return (data ?? []).sort((a, b) => a.name_tr.localeCompare(b.name_tr, 'tr-TR'));
    },
  });
}

export type AlertInput = {
  id: string | null;
  title: string;
  body: string;
  severity: AlertSeverity;
  provinceCodes: string[] | null;
  lng: number | null;
  lat: number | null;
  radiusKm: number | null;
  hours: number;
};

export function useSaveAreaAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: AlertInput) => {
      // Nullable arguments (new alert, the unused area kind): generated types cannot express null.
      const args = {
        p_id: v.id,
        p_title: v.title,
        p_body: v.body,
        p_severity: v.severity,
        p_province_codes: v.provinceCodes,
        p_lng: v.lng,
        p_lat: v.lat,
        p_radius_km: v.radiusKm,
        p_hours: v.hours,
      };
      const { error } = await requireSupabase().rpc(
        'mod_save_area_alert',
        args as typeof args & { p_id: string; p_province_codes: string[]; p_lng: number; p_lat: number; p_radius_km: number },
      );
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useDeleteAreaAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await requireSupabase().rpc('mod_delete_area_alert', { p_id: id });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

/** Most severe level among the alerts (for the banner colour). */
export function topSeverity(list: AreaAlert[]): AlertSeverity | null {
  if (list.some((a) => a.severity === 'danger')) return 'danger';
  if (list.some((a) => a.severity === 'warning')) return 'warning';
  return list.length > 0 ? 'info' : null;
}
