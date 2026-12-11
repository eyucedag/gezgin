import { localeTag } from '../../lib/i18n';
import { useKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { useAuthStore } from '../../features/auth/authStore';
import { useRoute } from '../../features/routes/api';
import { useRoutePeople } from '../../features/routes/members';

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
  const { setStatus, finish, discard } = useJourneys.getState();
  const [follow, setFollow] = useState(true);
  const [awake, setAwake] = useState(true);
  const offline = useOfflineMeta(j?.routeId);
  const mapRef = useRef<MapViewHandle>(null);
  const locale = localeTag(i18n.language);
  const track = useMemo(() => (j?.points ?? []).map((p) => [p.lng, p.lat] as [number, number]), [j?.points]);
  const mapRoute = useMemo(() => toMapRoute(j?.stops ?? [], track), [j?.stops, track]);
  // "You are here" uses the latest raw fix (shown even when it is too inaccurate to record).
  const here = j?.lastFix ?? j?.points[j.points.length - 1] ?? null;
  const user = useMemo(() => (here ? { lng: here.lng, lat: here.lat, accuracy: here.acc } : null), [here]);
  const [mapReady, setMapReady] = useState(false);
  const me = useAuthStore((s) => s.session?.user.id);
  const journeyRoute = useRoute(j?.routeId ?? undefined);
  const routeOwner = journeyRoute.data?.owner_id;
  const routePeople = useRoutePeople(j?.routeId ?? '', !!j?.routeId);

  // Keep the map on me while "follow" is on; before the first fix, start from the last known position.
  useEffect(() => {
    if (!mapReady || !follow) return;
    if (here) mapRef.current?.flyTo([here.lng, here.lat], 16);
  }, [mapReady, follow, here]);
  useEffect(() => {
    if (!mapReady || here) return;
    void Location.getLastKnownPositionAsync()
      .then((p) => p && mapRef.current?.flyTo([p.coords.longitude, p.coords.latitude], 16))
      .catch(() => undefined);
  }, [mapReady, here]);

  // On a shared route: the owner ends it for everyone, the others only for themselves.
  const routeNote = j?.routeId && (routePeople.data ?? []).length > 1 ? tr(routeOwner === me ? 'journeys.finishOwnerNote' : 'journeys.finishMemberNote') : null;
  if (!j) return <EmptyState icon={Footprints} title={tr('journeys.noneActive')} body={tr('journeys.noneActiveBody')} />;
  const confirmFinish = () =>
    Alert.alert(tr('journeys.finishTitle'), [tr('journeys.finishBody'), routeNote].filter(Boolean).join('\n\n'), [
      {
        text: tr('journeys.save'),
        onPress: () => {
          const routeId = j.routeId;
          finish();
          router.replace('/journeys');
          // A finished route journey offers a memory card (it can also be made later from the route page).
          if (routeId)
            Alert.alert(tr('memory.offerTitle'), tr('memory.offerBody'), [
              { text: tr('memory.later'), style: 'cancel' },
              { text: tr('memory.create'), onPress: () => router.push({ pathname: '/route-memory', params: { routeId } }) },
            ]);
        },
      },
      {
        text: tr('journeys.discard'),
        style: 'destructive',
        onPress: () => {
          discard();
          router.back();
        },
      },
      { text: tr('common.cancel'), style: 'cancel' },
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
          initialCenter={here ? [here.lng, here.lat] : j.stops[0] ? [j.stops[0].lng, j.stops[0].lat] : [35, 39]}
          initialZoom={15}
          background={t.colors.background}
          userDotColor={t.colors.info}
          clusterColor={t.colors.primary}
          language={i18n.language}
          userLocation={user}
          places={[]}
          route={mapRoute}
          longPressEnabled={false}
          onReady={() => setMapReady(true)}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        <Stat label={tr('journeys.distance')} value={formatDistance(j.distanceM, locale)} />
        <Stat label={tr('journeys.moving')} value={formatDuration(j.movingS, dur)} />
        {j.stops.length > 0 ? <Stat label={tr('journeys.stops')} value={`${j.passed.length}/${j.stops.length}`} /> : null}
      </View>
      {j.status === 'paused' ? <InlineMessage tone="secondary" text={tr('journeys.pausedNote')} /> : null}
      <InlineMessage tone="secondary" text={tr('journeys.foregroundOnly')} />
      <Checkbox label={tr('journeys.followMe')} checked={follow} onChange={setFollow} />
      <Checkbox label={tr('journeys.keepAwake')} checked={awake} onChange={setAwake} />
      {syncError ? <InlineMessage tone="secondary" text={tr('journeys.offlineQueued')} /> : null}
      <Button
        label={tr('journeys.centerMe')}
        variant="ghost"
        onPress={() => {
          setFollow(true);
          if (here) mapRef.current?.flyTo([here.lng, here.lat], 16);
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
