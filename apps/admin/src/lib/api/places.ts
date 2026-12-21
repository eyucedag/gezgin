/** Published places: search, merge duplicates, opening hours / season / price. */
import type { Database } from '@gezgin/shared/src/database.types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { raise } from './common';

export type AdminPlaceRow = Database['public']['Functions']['admin_find_places']['Returns'][number];

export type PlaceSort = 'popular' | 'visited' | 'reviewed';
export type RankedPlaceRow = Database['public']['Functions']['admin_rank_places']['Returns'][number];

/** Places ordered by weighted rating, visit count or review count (works with an empty search). */
export function useRankPlaces(query: string, sort: PlaceSort | '') {
  return useQuery({
    queryKey: ['admin-places-rank', query, sort],
    enabled: sort !== '',
    queryFn: async (): Promise<RankedPlaceRow[]> => {
      if (sort === '') return [];
      const { data, error } = await supabase.rpc('admin_rank_places', { p_query: query.trim(), p_sort: sort });
      if (error) raise(error);
      return data ?? [];
    },
  });
}

export function useFindPlaces(query: string) {
  return useQuery({
    queryKey: ['admin-places', query],
    enabled: query.trim().length >= 2,
    queryFn: async (): Promise<AdminPlaceRow[]> => {
      const { data, error } = await supabase.rpc('admin_find_places', { p_query: query.trim() });
      if (error) raise(error);
      return data ?? [];
    },
  });
}

/** Nearby published places of the same category (the duplicate check used for submissions), without the place itself. */
export function usePlaceDuplicates(p: AdminPlaceRow | null | undefined) {
  return useQuery({
    queryKey: ['place-duplicates', p?.id],
    enabled: !!p,
    queryFn: async () => {
      if (!p) return [];
      const { data, error } = await supabase.rpc('find_duplicate_candidates', { p_lng: p.lng, p_lat: p.lat, p_subcategory: p.subcategory, p_name: p.name });
      if (error) raise(error);
      return (data ?? []).filter((d) => d.id !== p.id);
    },
  });
}

export function useMergePlace() {
  const qc = useQueryClient();
  return useMutation({
    meta: { toast: true },
    mutationFn: async (v: { source: string; target: string; note: string }) => {
      const { data, error } = await supabase.rpc('admin_merge_place', { p_source: v.source, p_target: v.target, p_note: v.note });
      if (error) raise(error);
      return (data ?? {}) as Record<string, number | string>;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-places'] }),
  });
}

/** Opening hours, season and price as stored on the place (read through place_detail). */
export interface PlaceInfo {
  opening_hours: string | null;
  season_months: number[] | null;
  price_kind: PlacePriceKind | null;
  price_note: string | null;
  info_updated_at: string | null;
  open_confirmations: number;
  closed_reports: number;
}
export type PlacePriceKind = Database['public']['Enums']['place_price_kind'];

export function usePlaceInfo(id: string) {
  return useQuery({
    queryKey: ['admin-place-info', id],
    queryFn: async (): Promise<PlaceInfo | null> => {
      const { data, error } = await supabase.rpc('place_detail', { place_id: id });
      if (error) raise(error);
      if (data === null || typeof data !== 'object' || Array.isArray(data)) return null;
      const d = data as Record<string, unknown>;
      const strOrNull = (v: unknown) => (typeof v === 'string' ? v : null);
      return {
        opening_hours: strOrNull(d.opening_hours),
        season_months: Array.isArray(d.season_months) ? d.season_months.filter((m): m is number => typeof m === 'number') : null,
        price_kind: d.price_kind === 'free' || d.price_kind === 'paid' || d.price_kind === 'donation' ? d.price_kind : null,
        price_note: strOrNull(d.price_note),
        info_updated_at: strOrNull(d.info_updated_at),
        open_confirmations: typeof d.open_confirmations === 'number' ? d.open_confirmations : 0,
        closed_reports: typeof d.closed_reports === 'number' ? d.closed_reports : 0,
      };
    },
  });
}

export function useSetPlaceInfo(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { hours: string; months: number[]; priceKind: PlacePriceKind | null; priceNote: string }) => {
      const { error } = await supabase.rpc('admin_set_place_info', {
        p_place_id: id,
        p_opening_hours: v.hours,
        p_season_months: v.months,
        // null clears the price; the generated type does not mark the argument nullable.
        p_price_kind: v.priceKind as PlacePriceKind,
        p_price_note: v.priceNote,
      });
      if (error) raise(error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-place-info', id] }),
  });
}
