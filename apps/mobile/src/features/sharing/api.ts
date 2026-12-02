import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { requireSupabase } from '../../lib/supabase';
import { useAuthStore } from '../auth/authStore';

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

/** People sharing with me (positions refreshed every minute). */
export function useSharedWithMe() {
  const userId = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.withMe,
    enabled: userId !== undefined,
    refetchInterval: 60_000,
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

async function sendMyLocation() {
  const perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted) return;
  const pos = (await Location.getLastKnownPositionAsync({ maxAge: 60_000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  await requireSupabase().rpc('update_my_location', { p_lng: pos.coords.longitude, p_lat: pos.coords.latitude, p_accuracy: pos.coords.accuracy ?? undefined });
}

/** While I share and the app is open, my position is sent once a minute (owner decision: foreground only). */
export function useLocationSharer(enabled: boolean) {
  const shares = useMyShares();
  const sharing = enabled && (shares.data?.length ?? 0) > 0;
  useEffect(() => {
    if (!sharing) return;
    const run = () => {
      if (AppState.currentState === 'active') void sendMyLocation().catch(() => undefined);
    };
    run();
    const timer = setInterval(run, 60_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && run());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [sharing]);
}
