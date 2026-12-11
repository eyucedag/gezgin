import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Checkbox, InlineMessage, LoadingState, Screen, Text } from '../components/ui';
import { useJourneys } from '../features/journeys/store';
import { useRoute } from '../features/routes/api';

/** Before a journey: what is recorded, the track choice and (if needed) location permission with an explanation. */
export default function JourneyStart() {
  const { t: tr } = useTranslation();
  const { routeId } = useLocalSearchParams<{ routeId?: string }>();
  const route = useRoute(routeId);
  const active = useJourneys((s) => s.active);
  const start = useJourneys((s) => s.start);
  const [keepTrack, setKeepTrack] = useState(false); // Privacy by default (KVKK): the track is kept only if the user asks.
  const [error, setError] = useState<string | null>(null);
  if (routeId && route.isPending) return <LoadingState />;

  const go = async () => {
    setError(null);
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      setError(perm.canAskAgain ? 'journeys.permissionDenied' : 'journeys.permissionBlocked');
      return;
    }
    const r = route.data;
    start({ routeId: r?.id ?? null, routeTitle: r?.title ?? null, stops: (r?.route_stops ?? []).map((s) => ({ lng: s.lng, lat: s.lat })), keepTrack });
    router.replace('/journey');
  };

  return (
    <Screen>
      <Text variant="heading">{route.data?.title ?? tr('journeys.free')}</Text>
      <Text tone="secondary">{tr('journeys.whatIsRecorded')}</Text>
      <InlineMessage tone="secondary" text={tr('journeys.foregroundOnly')} />
      <Checkbox label={tr('journeys.keepTrack')} checked={keepTrack} onChange={setKeepTrack} />
      <Text variant="caption" tone="secondary">
        {tr(keepTrack ? 'journeys.keepTrackOn' : 'journeys.keepTrackOff')}
      </Text>
      {active ? <InlineMessage tone="danger" text={tr('journeys.alreadyActive')} /> : null}
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
      <Button label={tr('journeys.start')} disabled={!!active} onPress={() => void go()} />
    </Screen>
  );
}
