/** Wrong-info reports on places. */
import type { Database } from '@gezgin/shared/src/database.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise, type Tables } from './common';

export type PlaceReportStatus = Database['public']['Enums']['place_report_status'];

export type PlaceReportRow = Tables['place_reports']['Row'] & { place_name: string | null };

export function usePlaceReports(status: PlaceReportStatus | 'all') {
  return useQuery({
    queryKey: ['place-reports', status],
    refetchInterval: 60_000,
    queryFn: async (): Promise<PlaceReportRow[]> => {
      let q = supabase.from('place_reports').select('*, places(name)').order('created_at', { ascending: false }).limit(500);
      if (status !== 'all') q = q.eq('status', status);
      const { data, error } = await q;
      if (error) raise(error);
      return (data ?? []).map(({ places, ...r }) => ({ ...r, place_name: places?.name ?? null }));
    },
  });
}

export function usePlaceReport(id: string) {
  return useQuery({
    queryKey: ['place-reports', 'one', id],
    queryFn: async (): Promise<PlaceReportRow | null> => {
      const { data, error } = await supabase.from('place_reports').select('*, places(name)').eq('id', id).maybeSingle();
      if (error) raise(error);
      if (!data) return null;
      const { places, ...r } = data;
      return { ...r, place_name: places?.name ?? null };
    },
  });
}

/** Public place card data (same RPC the app uses); null when the place is no longer published. */
export function usePlaceSummary(id: string | null | undefined) {
  return useQuery({
    queryKey: ['place-summary', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('place_detail', { place_id: id ?? '' });
      if (error) raise(error);
      const d = data as { lng?: unknown; lat?: unknown; subcategory?: unknown; description?: unknown } | null;
      if (!d || typeof d.lng !== 'number' || typeof d.lat !== 'number' || typeof d.subcategory !== 'string') return null;
      return { lng: d.lng, lat: d.lat, subcategory: d.subcategory, description: typeof d.description === 'string' ? d.description : '' };
    },
  });
}

export function useSetPlaceReportStatus() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (v: { id: string; status: PlaceReportStatus }) => {
      const { error } = await supabase.rpc('admin_set_place_report_status', { p_report_id: v.id, p_status: v.status });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['place-reports'] }),
  });
}
