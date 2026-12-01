import * as Location from 'expo-location';
import { useCallback, useEffect, useState } from 'react';
import { useMapCenter } from '../map/focusStore';
import type { LatLng } from './weather';

export type WeatherSource = 'me' | 'map';

/**
 * Points the weather / sensor tools can use: the user's position (only with location permission) and the area
 * shown on the map. `requestPermission` is called from an explained button, never automatically.
 */
export function useWeatherPoints(): { me: LatLng | null; map: LatLng | null; meAvailable: boolean; requestPermission: () => Promise<void> } {
  const center = useMapCenter((s) => s.center);
  const [me, setMe] = useState<LatLng | null>(null);
  const [meAvailable, setMeAvailable] = useState(false);

  const load = useCallback(async () => {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) return;
    setMeAvailable(true);
    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    setMe({ lat: pos.coords.latitude, lng: pos.coords.longitude });
  }, []);

  useEffect(() => {
    // Deferred so state is never set synchronously inside the effect.
    const timer = setTimeout(() => void load().catch(() => undefined), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const requestPermission = useCallback(async () => {
    const res = await Location.requestForegroundPermissionsAsync();
    if (res.granted) await load().catch(() => undefined);
  }, [load]);

  return { me, map: center ? { lng: center[0], lat: center[1] } : null, meAvailable, requestPermission };
}
