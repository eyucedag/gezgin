import { localeTag } from '../../lib/i18n';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View, type HostInstance } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { Button, ErrorState, InlineMessage, LoadingState, MoreMenu, Screen, Text } from '../../components/ui';
import { MapView, type MapViewHandle } from '../../features/map/MapView';
import { MAP_STYLE_URL } from '../../features/map/config';
import { formatDistance } from '../../features/places/geo';
import { useDeleteJourney, useJourneyTrack, useMyJourneys } from '../../features/journeys/api';
import { formatDuration } from '../../features/journeys/track';
import { JourneySummaryCard } from '../../features/journeys/JourneySummaryCard';
import { boundsOf } from '../../features/routes/routeGeo';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

export default function JourneyDetail() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const list = useMyJourneys();
  const track = useJourneyTrack(id);
  const del = useDeleteJourney();
  const mapRef = useRef<MapViewHandle>(null);
  const cardRef = useRef<HostInstance>(null);
  const [cardBusy, setCardBusy] = useState(false);
  const [cardFailed, setCardFailed] = useState(false);
  const j = list.data?.find((x) => x.id === id);
  const mapRoute = useMemo(() => ({ stops: [], track: track.data ?? [] }), [track.data]);
  const locale = localeTag(i18n.language);
  if (list.isPending || track.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  if (!j) return <ErrorState messageKey="journeys.notFound" />;
  const pts = (track.data ?? []).map(([lng, lat]) => ({ lng, lat }));
  const bounds = boundsOf(pts);
  const fmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const shareCard = async () => {
    setCardBusy(true);
    setCardFailed(false);
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('sharing_unavailable');
      const uri = await captureRef(cardRef, { format: 'png', quality: 1, result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png' });
    } catch {
      setCardFailed(true);
    } finally {
      setCardBusy(false);
    }
  };
  const confirm = (trackOnly: boolean) =>
    Alert.alert(tr(trackOnly ? 'journeys.deleteTrackConfirm' : 'journeys.deleteConfirm'), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('posts.delete'), style: 'destructive', onPress: () => del.mutate({ id: j.id, trackOnly }, { onSuccess: () => (trackOnly ? undefined : router.back()) }) },
    ]);
  return (
    <Screen>
      <Stack.Screen
        options={{
          title: j.route_title ?? tr('journeys.free'),
          headerRight: () => (
            <MoreMenu
              actions={[
                ...(pts.length > 0 ? [{ label: tr('journeys.deleteTrack'), destructive: true, run: () => confirm(true) }] : []),
                { label: tr('journeys.delete'), destructive: true, run: () => confirm(false) },
              ]}
            />
          ),
        }}
      />
      {pts.length > 1 ? (
        <View style={{ height: 280, borderRadius: t.radius.card, overflow: 'hidden', borderWidth: 1, borderColor: t.colors.border }}>
          <MapView
            ref={mapRef}
            styleUrl={MAP_STYLE_URL}
            initialCenter={[pts[0]?.lng ?? 35, pts[0]?.lat ?? 39]}
            initialZoom={13}
            background={t.colors.background}
            userDotColor={t.colors.info}
            clusterColor={t.colors.primary}
            language={i18n.language}
            userLocation={null}
            places={[]}
            route={mapRoute}
            longPressEnabled={false}
            onReady={() => bounds && mapRef.current?.fitBounds(bounds, 30)}
          />
        </View>
      ) : (
        <Text tone="secondary">{tr(j.keep_track ? 'journeys.noTrackYet' : 'journeys.trackNotKept')}</Text>
      )}
      <Text>
        {fmt.format(new Date(j.started_at))} · {formatDistance(j.distance_m, locale)} · {formatDuration(j.moving_s, { h: tr('journeys.h'), m: tr('journeys.m') })}
        {j.route_id ? ` · ${tr('journeys.stopsPassed', { count: j.stops_passed })}` : ''}
        {j.ascent_m > 0 || j.descent_m > 0 ? ` · ↑ ${j.ascent_m} m ↓ ${j.descent_m} m` : ''}
      </Text>
      {j.route_id ? <Button label={tr('memory.create')} variant="secondary" onPress={() => router.push({ pathname: '/route-memory', params: { routeId: j.route_id ?? '' } })} /> : null}
      {j.distance_m > 0 ? (
        <View style={{ alignItems: 'center', gap: t.spacing.sm }}>
          <JourneySummaryCard cardRef={cardRef} data={{ title: j.route_title ?? tr('journeys.free'), startedAt: j.started_at, distanceM: j.distance_m, movingS: j.moving_s, ascentM: j.ascent_m, descentM: j.descent_m, track: pts }} />
          <Button label={tr('journeys.card.share')} variant="secondary" loading={cardBusy} onPress={() => void shareCard()} />
          {cardFailed ? <InlineMessage tone="danger" text={tr('journeys.card.failed')} /> : null}
        </View>
      ) : null}
      {del.error ? <InlineMessage tone="danger" text={tr(errorKey(del.error))} /> : null}

    </Screen>
  );
}
