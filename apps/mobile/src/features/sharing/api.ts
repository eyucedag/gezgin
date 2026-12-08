import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';
import { useOnRouteJourney } from '../routes/live';

export const SHARE_MINUTES = [30, 60, 120, 480, 1440] as const;
export type ShareMinutes = (typeof SHARE_MINUTES)[number];
export type SharePrecision = 'exact' | 'approximate';

const keys = { all: ['sharing'] as const, mine: ['sharing', 'mine'] as const, withMe: ['sharing', 'with-me'] as const, mutual: ['sharing', 'mutual'] as const };

export function useMutualFollowers() {
  return useQuery({
    queryKey: keys.mutual,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_mutual_followers');
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Who I am sharing with right now. */
export function useMyShares() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.mine,
    enabled: userId !== undefined,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('my_location_shares');
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** People sharing with me (refreshed every 20 s; they send only when moving). */
export function useSharedWithMe() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.withMe,
    enabled: userId !== undefined,
    refetchInterval: 20_000,
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('shared_with_me');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useStartShare() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ viewers, minutes, precision }: { viewers: string[]; minutes: ShareMinutes; precision: SharePrecision }) => {
      const { error } = await requireSupabase().rpc('start_location_share', { p_viewers: viewers, p_minutes: minutes, p_precision: precision });
      if (error) throw error;
      await sendMyLocation();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useStopShare() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (viewer: string | null) => {
      const { error } = await requireSupabase().rpc('stop_location_share', viewer ? { p_viewer: viewer } : {});
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

async function sendPosition(coords: { longitude: number; latitude: number; accuracy: number | null }) {
  await requireSupabase().rpc('update_my_location', { p_lng: coords.longitude, p_lat: coords.latitude, p_accuracy: coords.accuracy ?? undefined });
}

async function sendMyLocation() {
  const perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted) return;
  const pos = (await Location.getLastKnownPositionAsync({ maxAge: 60_000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  await sendPosition(pos.coords);
}

/** Moving at least this far sends a new position; standing still sends nothing (owner decision 2026-12-03). */
export const SHARE_MIN_MOVE_M = 50;
/** …but never more often than this. */
export const SHARE_MIN_GAP_MS = 15_000;

/** Distance in metres between two points (haversine). */
export function distanceM(a: { lng: number; lat: number }, b: { lng: number; lat: number }): number {
  const r = 6_371_000;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

/** Whether a new position should be sent, given the last one sent. */
export function shouldSend(last: { lng: number; lat: number; at: number } | null, next: { lng: number; lat: number; at: number }): boolean {
  if (!last) return true;
  return next.at - last.at >= SHARE_MIN_GAP_MS && distanceM(last, next) >= SHARE_MIN_MOVE_M;
}

/**
 * While I share (or am on a route journey, for the others on it) and the app is open, my position is sent when I
 * move (foreground only); nothing is sent while I stand still.
 */
export function useLocationSharer(enabled: boolean) {
  const shares = useMyShares();
  const onRoute = useOnRouteJourney();
  const sharing = enabled && ((shares.data?.length ?? 0) > 0 || onRoute);
  useEffect(() => {
    if (!sharing) return;
    let last: { lng: number; lat: number; at: number } | null = null;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    // A move that came too soon after the last send is kept and sent when the gap is over, so the final
    // position before stopping is never lost.
    let pending: Location.LocationObject['coords'] | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const send = (coords: Location.LocationObject['coords']) => {
      last = { lng: coords.longitude, lat: coords.latitude, at: Date.now() };
      void sendPosition(coords).catch(() => {
        last = null;
      });
    };
    const flush = () => {
      timer = null;
      if (cancelled || !pending || AppState.currentState !== 'active') return;
      const p = pending;
      pending = null;
      send(p);
    };
    const onPos = (pos: Location.LocationObject) => {
      if (AppState.currentState !== 'active') return;
      const next = { lng: pos.coords.longitude, lat: pos.coords.latitude, at: Date.now() };
      if (shouldSend(last, next)) {
        pending = null;
        if (timer) clearTimeout(timer);
        timer = null;
        send(pos.coords);
        return;
      }
      if (last && distanceM(last, next) >= SHARE_MIN_MOVE_M) {
        pending = pos.coords;
        if (!timer) timer = setTimeout(flush, Math.max(0, last.at + SHARE_MIN_GAP_MS - next.at));
      }
    };
    void (async () => {
      const perm = await Location.getForegroundPermissionsAsync();
      if (!perm.granted || cancelled) return;
      const s = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: SHARE_MIN_MOVE_M, timeInterval: SHARE_MIN_GAP_MS },
        onPos,
      );
      if (cancelled) s.remove();
      else sub = s;
    })().catch(() => undefined);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      sub?.remove();
    };
  }, [sharing]);
}
