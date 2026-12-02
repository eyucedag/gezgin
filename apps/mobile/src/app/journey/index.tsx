import { useKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, Checkbox, EmptyState, InlineMessage, Screen, Text } from '../../components/ui';
import { MapView, type MapViewHandle } from '../../features/map/MapView';
import { MAP_STYLE_URL } from '../../features/map/config';
import { formatDistance } from '../../features/places/geo';
import { useJourneys } from '../../features/journeys/store';
import { formatDuration } from '../../features/journeys/track';
import { toMapRoute } from '../../features/routes/routeGeo';
import { useOfflineMeta } from '../../features/offline/OfflineSection';
import { useTheme } from '../../theme';
import { Footprints } from 'lucide-react-native';

function KeepAwake() {
  useKeepAwake();
  return null;
}

/** The running journey: map with route + track, totals, pause / resume / finish. */
export default function JourneyScreen() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const j = useJourneys((s) => s.active);
  const syncError = useJourneys((s) => s.lastSyncError);
  const { setStatus, finish } = useJourneys.getState();
  const [awake, setAwake] = useState(true);
  const offline = useOfflineMeta(j?.routeId);
  const mapRef = useRef<MapViewHandle>(null);
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;
  const track = useMemo(() => (j?.points ?? []).map((p) => [p.lng, p.lat] as [number, number]), [j?.points]);
  const mapRoute = useMemo(() => toMapRoute(j?.stops ?? [], track), [j?.stops, track]);
  const last = j?.points[j.points.length - 1];
  const user = useMemo(() => (last ? { lng: last.lng, lat: last.lat, accuracy: last.acc } : null), [last]);

  if (!j) return <EmptyState icon={Footprints} title={tr('journeys.noneActive')} body={tr('journeys.noneActiveBody')} />;
  const confirmFinish = () =>
    Alert.alert(tr('journeys.finishConfirm'), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      {
        text: tr('journeys.finish'),
        onPress: () => {
          finish();
          router.back();
        },
      },
    ]);
  const dur = { h: tr('journeys.h'), m: tr('journeys.m') };

  return (
    <Screen>
      {awake && j.status === 'active' ? <KeepAwake /> : null}
      <Text variant="heading">{j.routeTitle ?? tr('journeys.free')}</Text>
      <View style={{ height: 300, borderRadius: t.radius.card, overflow: 'hidden', borderWidth: 1, borderColor: t.colors.border }}>
        <MapView
          key={offline ? 'offline' : 'online'}
          offlineRouteId={offline && j.routeId ? j.routeId : null}
          ref={mapRef}
          styleUrl={MAP_STYLE_URL}
          initialCenter={last ? [last.lng, last.lat] : j.stops[0] ? [j.stops[0].lng, j.stops[0].lat] : [35, 39]}
          initialZoom={15}
          background={t.colors.background}
          userDotColor={t.colors.info}
          clusterColor={t.colors.primary}
          language={i18n.language}
          userLocation={user}
          places={[]}
          route={mapRoute}
          longPressEnabled={false}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        <Stat label={tr('journeys.distance')} value={formatDistance(j.distanceM, locale)} />
        <Stat label={tr('journeys.moving')} value={formatDuration(j.movingS, dur)} />
        {j.stops.length > 0 ? <Stat label={tr('journeys.stops')} value={`${j.passed.length}/${j.stops.length}`} /> : null}
      </View>
      {j.status === 'paused' ? <InlineMessage tone="secondary" text={tr('journeys.pausedNote')} /> : null}
      <InlineMessage tone="secondary" text={tr('journeys.foregroundOnly')} />
      <Checkbox label={tr('journeys.keepAwake')} checked={awake} onChange={setAwake} />
      {syncError ? <InlineMessage tone="secondary" text={tr('journeys.offlineQueued')} /> : null}
      <Button
        label={tr('journeys.centerMe')}
        variant="ghost"
        onPress={() => {
          if (last) mapRef.current?.flyTo([last.lng, last.lat], 16);
          else void Location.getLastKnownPositionAsync().then((p) => p && mapRef.current?.flyTo([p.coords.longitude, p.coords.latitude], 16));
        }}
      />
      {j.status === 'active' ? (
        <Button label={tr('journeys.pause')} variant="secondary" onPress={() => setStatus('paused')} />
      ) : (
        <Button label={tr('journeys.resume')} onPress={() => setStatus('active')} />
      )}
      <Button label={tr('journeys.finish')} variant="danger" onPress={confirmFinish} />
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text variant="title">{value}</Text>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </View>
  );
}
