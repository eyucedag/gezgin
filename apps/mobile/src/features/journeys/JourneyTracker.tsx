import * as Location from 'expo-location';
import { useEffect } from 'react';
import { Alert, AppState } from 'react-native';
import i18n from '../../lib/i18n';
import { useJourneys } from './store';
import { useDailyPeak } from '../tools/dailyPeak';

/**
 * Mounted once at the app root: records GPS fixes for the active journey while the app is open
 * (owner decision: no background tracking in Expo Go) and uploads the offline outbox periodically.
 */
export function JourneyTracker({ enabled }: { enabled: boolean }) {
  const loaded = useJourneys((s) => s.loaded);
  const status = useJourneys((s) => s.active?.status ?? null);

  useEffect(() => {
    if (enabled && !loaded) void useJourneys.getState().load();
    // Once the device's journeys are known: close the ones left open on the server that it no longer has.
    if (enabled && loaded) void useJourneys.getState().finishStale().catch(() => undefined);
  }, [enabled, loaded]);

  useEffect(() => {
    if (!enabled || status !== 'active') return;
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    void Location.getForegroundPermissionsAsync()
      .then(async (perm) => {
        if (!perm.granted || cancelled) return;
        const s = await Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, distanceInterval: 5, timeInterval: 3000 }, (l) =>
          {
            useJourneys.getState().addFix({ t: l.timestamp, lng: l.coords.longitude, lat: l.coords.latitude, acc: l.coords.accuracy ?? null }, { alt: l.coords.altitude, acc: l.coords.altitudeAccuracy });
            useDailyPeak.getState().record({ altitude: l.coords.altitude, accuracy: l.coords.altitudeAccuracy, at: l.timestamp, lng: l.coords.longitude, lat: l.coords.latitude });
          },
        );
        if (cancelled) s.remove();
        else sub = s;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [enabled, status]);

  // Outbox: every 30 s while the app is open, and when it comes back to the foreground.
  useEffect(() => {
    if (!enabled) return;
    const run = () => {
      const s = useJourneys.getState();
      if (s.active || s.pending.length > 0) void s.sync();
      // The route owner may have ended the route journey for everyone.
      void s
        .checkEnded()
        .then((title) => {
          if (title !== null) Alert.alert(i18n.t('journeys.endedByOwnerTitle'), i18n.t('journeys.endedByOwnerBody', { name: title }));
        })
        .catch(() => undefined);
    };
    const timer = setInterval(run, 30_000);
    const appSub = AppState.addEventListener('change', (st) => {
      if (st === 'active') {
        run();
        void useJourneys.getState().finishStale().catch(() => undefined);
      }
    });
    return () => {
      clearInterval(timer);
      appSub.remove();
    };
  }, [enabled]);

  return null;
}
