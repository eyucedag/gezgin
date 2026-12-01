import * as Location from 'expo-location';
import { useCallback, useState } from 'react';
import type { UserLocation } from './bridge';

export type LocationStatus = 'idle' | 'needsExplanation' | 'locating' | 'denied' | 'blocked' | 'unavailable' | 'ok';

/**
 * Foreground location only (no background tracking in Phase 2).
 * Flow: explain first (our sheet) → system prompt → one position fix. Nothing is sent to the server.
 */
export function useCurrentLocation() {
  const [status, setStatus] = useState<LocationStatus>('idle');
  const [location, setLocation] = useState<UserLocation | null>(null);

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

  const dismiss = useCallback(() => setStatus((s) => (s === 'locating' ? s : 'idle')), []);

  return { status, location, locate, requestPermission, dismiss };
}
