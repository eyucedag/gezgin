import { localeTag } from '../../lib/i18n';
import { MapPin } from 'lucide-react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { SunLine } from '../../features/astro/SunMoon';
import { useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, View } from 'react-native';
import { Button, CollapsibleSection, ErrorState, InlineMessage, LoadingState, MoreMenu, Screen, Text } from '../../components/ui';
import { MapView, type MapViewHandle } from '../../features/map/MapView';
import { MAP_STYLE_URL } from '../../features/map/config';
import { useDeleteRoute, useRoute } from '../../features/routes/api';
import { directionsUrl } from '../../features/routes/directions';
import { Budget } from '../../features/routes/Budget';
import { Checklist } from '../../features/routes/Checklist';
import { RoutePeople } from '../../features/routes/RoutePeople';
import { useRoutePeople, useRouteRealtime } from '../../features/routes/members';
import { useAuthStore } from '../../features/auth/authStore';
import { draftFromRoute, useRouteDraft } from '../../features/routes/draftStore';
import { boundsOf, toMapRoute } from '../../features/routes/routeGeo';
import { errorKey } from '../../lib/errors';
import { OfflineSection, useOfflineMeta } from '../../features/offline/OfflineSection';
import { useTheme } from '../../theme';
import { modesLabel, modesOf } from '../../features/routes/modes';
import { stopCaption } from '../../features/routes/stopCaption';
import { useJourneys } from '../../features/journeys/store';

export default function RouteDetail() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const route = useRoute(id);
  const me = useAuthStore((s) => s.session?.user.id);
  useRouteRealtime(id);
  const del = useDeleteRoute();
  const start = useRouteDraft((s) => s.start);
  const mapRef = useRef<MapViewHandle>(null);
  const stops = useMemo(() => route.data?.route_stops ?? [], [route.data]);
  const offline = useOfflineMeta(id);
  const activeJourney = useJourneys((s) => s.active);
  const people = useRoutePeople(id ?? '', !!id);
  const peopleCount = (people.data ?? []).filter((p) => p.role !== 'invited').length;
  const mapRoute = useMemo(() => toMapRoute(stops), [stops]);
  const locale = localeTag(i18n.language);
  const fmtDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });

  if (route.isPending) return <LoadingState />;
  if (route.isError && route.data === undefined) return <ErrorState messageKey={errorKey(route.error)} onRetry={() => void route.refetch()} />;
  const r = route.data;
  if (!r)
    return (
      <Screen>
        <InlineMessage tone="secondary" text={tr('routes.notFound')} />
      </Screen>
    );
  const bounds = boundsOf(stops);
  const modes = modesOf(r);
  const directions = directionsUrl(stops, modes);
  const dates = [r.starts_on, r.ends_on].filter((d): d is string => !!d).map((d) => fmtDate.format(new Date(`${d}T12:00:00`)));
  const confirmDelete = () =>
    Alert.alert(tr('routes.deleteConfirm'), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('routes.delete'), style: 'destructive', onPress: () => del.mutate(r.id, { onSuccess: () => router.back() }) },
    ]);

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: r.title,
          headerRight: () => (
            <MoreMenu
              actions={[
                {
                  label: tr('routes.edit'),
                  run: () => {
                    start(draftFromRoute(r));
                    router.push('/route-edit');
                  },
                },
                { label: tr('routes.sendInChat'), run: () => router.push({ pathname: '/send-route', params: { routeId: r.id, name: r.title } }) },
                ...(r.owner_id === me ? [{ label: tr('routes.delete'), destructive: true, run: confirmDelete }] : []),
              ]}
            />
          ),
        }}
      />
      {route.isError && errorKey(route.error) === 'errors.network' ? <InlineMessage tone="secondary" text={tr('common.offlineSaved')} /> : null}
      <View style={{ height: 260, borderRadius: t.radius.card, overflow: 'hidden', borderWidth: 1, borderColor: t.colors.border }}>
        <MapView
          key={offline ? 'offline' : 'online'}
          offlineRouteId={offline ? r.id : null}
          ref={mapRef}
          styleUrl={MAP_STYLE_URL}
          initialCenter={stops[0] ? [stops[0].lng, stops[0].lat] : [35, 39]}
          initialZoom={stops.length > 0 ? 10 : 5}
          background={t.colors.background}
          userDotColor={t.colors.info}
          clusterColor={t.colors.primary}
          language={i18n.language}
          userLocation={null}
          places={[]}
          route={mapRoute}
          longPressEnabled={false}
          onReady={() => {
            if (bounds) mapRef.current?.fitBounds(bounds, 40);
          }}
        />
      </View>
      <Text tone="secondary">
        {[modesLabel(modes, tr), dates.join(' – '), stops.length > 0 ? tr('routes.stopCount', { count: stops.length }) : null, peopleCount > 1 ? tr('routes.peopleCount', { count: peopleCount }) : null]
          .filter(Boolean)
          .join(' · ')}
      </Text>
      {r.starts_on && stops[0] ? <SunLine date={new Date(`${r.starts_on}T12:00:00`)} lat={stops[0].lat} lng={stops[0].lng} /> : null}
      {r.notes ? <Text>{r.notes}</Text> : null}
      {stops.length > 0 ? (
        <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
          <View style={{ flex: 1 }}>
            {activeJourney?.routeId === r.id ? (
              <Button label={tr('journeys.continueOnRoute')} onPress={() => router.push('/journey')} />
            ) : (
              <Button label={tr('routes.startJourney')} onPress={() => router.push({ pathname: '/journey-start', params: { routeId: r.id } })} />
            )}
          </View>
          {directions ? (
            <View style={{ flex: 1 }}>
              {/* Turn-by-turn in the phone's maps app, through all stops in order. */}
              <Button label={tr('routes.directions')} variant="secondary" onPress={() => void Linking.openURL(directions)} />
            </View>
          ) : null}
        </View>
      ) : null}
      <CollapsibleSection icon={MapPin} title={tr('routes.stops')} tint={0} defaultOpen={false} summary={stops.length > 0 ? tr('routes.stopCount', { count: stops.length }) : null}>
        {stops.length === 0 ? <Text tone="secondary">{tr('routes.noStops')}</Text> : null}
        {stops.map((s, i) => (
          <View key={s.id} style={{ flexDirection: 'row', gap: t.spacing.sm, paddingVertical: t.spacing.xxs }}>
            <Text variant="bodyStrong" style={{ width: 24 }}>
              {i + 1}
            </Text>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{s.name}</Text>
              <Text variant="caption" tone="secondary">
                {stopCaption(s.stop_type, i, stops.length, tr)}
              </Text>
              {s.starts_on || s.ends_on ? (
                <Text variant="caption" tone="secondary">
                  {[s.starts_on, s.ends_on].filter((d): d is string => !!d).map((d) => fmtDate.format(new Date(`${d}T12:00:00`))).join(' – ')}
                </Text>
              ) : null}
              {s.note ? <Text tone="secondary">{s.note}</Text> : null}
            </View>
          </View>
        ))}
        <Text variant="caption" tone="secondary">
          {tr('routes.straightLineNote')}
        </Text>
      </CollapsibleSection>
      <RoutePeople routeId={r.id} isOwner={r.owner_id === me} me={me} />
      <Budget routeId={r.id} people={r.people_count ?? null} stopNames={[...new Set(stops.map((s) => s.name))]} />
      <Checklist routeId={r.id} />
      <OfflineSection routeId={r.id} stops={stops} />
      <Button label={tr('memory.create')} variant="ghost" onPress={() => router.push({ pathname: '/route-memory', params: { routeId: r.id } })} />
      {del.error ? <InlineMessage tone="danger" text={tr(errorKey(del.error))} /> : null}

    </Screen>
  );
}
