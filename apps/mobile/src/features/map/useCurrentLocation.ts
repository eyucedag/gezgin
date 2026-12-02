import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import type { UserLocation } from './bridge';

const PROMPT_SHOWN_KEY = 'gezgin.locationPromptShown.v1';

export type LocationStatus = 'idle' | 'needsExplanation' | 'locating' | 'denied' | 'blocked' | 'unavailable' | 'ok';

/**
 * Foreground location only (no background tracking in Phase 2).
 * Flow: explain first (our sheet) → system prompt → one position fix. Nothing is sent to the server.
 */
export function useCurrentLocation(live = false) {
  const [status, setStatus] = useState<LocationStatus>('idle');
  const [location, setLocation] = useState<UserLocation | null>(null);

  const granted = status === 'ok';
  // Live dot: while `live` (map on screen) and permission is already granted, follow the position.
  // Never asks for permission here; `locate()` does that with an explanation first.
  useEffect(() => {
    if (!live) return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    void Location.getForegroundPermissionsAsync()
      .then(async (perm) => {
        if (!perm.granted || cancelled) return;
        const s = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 10, timeInterval: 5000 }, (p) =>
          setLocation({ lng: p.coords.longitude, lat: p.coords.latitude, accuracy: p.coords.accuracy ?? null }),
        );
        if (cancelled) s.remove();
        else sub = s;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      sub?.remove();
    };
    // `granted` re-runs this after permission is granted through locate() / requestPermission().
  }, [live, granted]);

  const fix = useCallback(async (): Promise<UserLocation | null> => {
    setStatus('locating');
    try {
      const last = await Location.getLastKnownPositionAsync({ maxAge: 60_000, requiredAccuracy: 200 });
      const pos = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
      const loc = { lng: pos.coords.longitude, lat: pos.coords.latitude, accuracy: pos.coords.accuracy ?? null };
      setLocation(loc);
      setStatus('ok');
      return loc;
    } catch {
      setStatus('unavailable');
      return null;
    }
  }, []);

  /** Call when the user taps "go to my location". */
  const locate = useCallback(async (): Promise<UserLocation | null> => {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.granted) return fix();
    if (perm.canAskAgain) {
      setStatus('needsExplanation');
      return null;
    }
    setStatus('blocked');
    return null;
  }, [fix]);

  /** Call after the user accepted our explanation. */
  const requestPermission = useCallback(async (): Promise<UserLocation | null> => {
    const res = await Location.requestForegroundPermissionsAsync();
    if (res.granted) return fix();
    setStatus(res.canAskAgain ? 'denied' : 'blocked');
    return null;
  }, [fix]);

  /**
   * On app start: with permission, get a fix; without it, show our explanation once per install
   * (never the system prompt directly, never a "blocked" message unasked).
   */
  const autoLocate = useCallback(async (): Promise<UserLocation | null> => {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.granted) return fix();
    if (!perm.canAskAgain) return null;
    const shown = await AsyncStorage.getItem(PROMPT_SHOWN_KEY).catch(() => null);
    if (shown) return null;
    await AsyncStorage.setItem(PROMPT_SHOWN_KEY, '1').catch(() => undefined);
    setStatus('needsExplanation');
    return null;
  }, [fix]);

  const dismiss = useCallback(() => setStatus((s) => (s === 'locating' ? s : 'idle')), []);

  return { status, location, locate, autoLocate, requestPermission, dismiss };
}
