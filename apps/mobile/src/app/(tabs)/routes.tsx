import { GuestPrompt } from '../../features/auth/GuestPrompt';
import { useIsGuest } from '../../features/auth/authStore';
import { ModeIcon } from '../../features/routes/ModeIcon';
import { router } from 'expo-router';
import { Route } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { Button, EmptyState, ErrorState, LoadingState, Text, useRefreshControl, cardShadow, READABLE, Hero } from '../../components/ui';
import { useMyRoutes } from '../../features/routes/api';
import { RouteInvites } from '../../features/routes/RouteInvites';
import { useAuthStore } from '../../features/auth/authStore';
import { useJourneys } from '../../features/journeys/store';
import { emptyDraft, useRouteDraft } from '../../features/routes/draftStore';
import { totalDistance } from '../../features/routes/routeGeo';
import { formatDistance } from '../../features/places/geo';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

export default function RoutesTab() {
  const guest = useIsGuest();
  if (guest) return <GuestPrompt />;
  return <RoutesTabSigned />;
}

function RoutesTabSigned() {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const { t: tr, i18n } = useTranslation();
  const routes = useMyRoutes();
  const me = useAuthStore((s) => s.session?.user.id);
  const start = useRouteDraft((s) => s.start);
  const active = useJourneys((s) => s.active);
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;
  const newRoute = () => {
    start(emptyDraft());
    router.push('/route-edit');
  };
  if (routes.isPending) return <LoadingState />;
  if (routes.isError) return <ErrorState messageKey={errorKey(routes.error)} onRetry={() => void routes.refetch()} />;
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Hero title={tr('hero.routesTitle')} subtitle={tr('hero.routesSub', { count: routes.data.length })} />
      <FlatList
        refreshControl={refreshControl}
        style={{ flex: 1 }}
        contentContainerStyle={[{ padding: t.spacing.sm, gap: t.spacing.sm }, READABLE]}
        data={routes.data}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={
          <View style={{ gap: t.spacing.sm }}>
            {active ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/journey')}
                style={{ padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.primary }}
              >
                <Text variant="bodyStrong" style={{ color: t.colors.textOnPrimary }}>
                  {tr(active.status === 'paused' ? 'journeys.bannerPaused' : 'journeys.bannerActive', { name: active.routeTitle ?? tr('journeys.free') })}
                </Text>
              </Pressable>
            ) : null}
            <RouteInvites />
            <Button label={tr('routes.new')} onPress={newRoute} />
            {!active ? <Button label={tr('journeys.startFree')} variant="secondary" onPress={() => router.push('/journey-start')} /> : null}
            <Button label={tr('journeys.historyTitle')} variant="secondary" onPress={() => router.push('/journeys')} />
          </View>
        }
        ListEmptyComponent={<EmptyState icon={Route} title={tr('routes.emptyTitle')} body={tr('routes.emptyBody')} />}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/route/[id]', params: { id: item.id } })}
            style={({ pressed }) => [
              { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface, opacity: pressed ? 0.85 : 1 },
              cardShadow(t.scheme),
            ]}
          >
            <ModeIcon mode={item.mode} />
            <View style={{ flex: 1, gap: t.spacing.xxs }}>
            <Text variant="bodyStrong">{item.title}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
              <Text variant="caption" tone="secondary">
                {[item.owner_id !== me ? tr('routes.people.shared') : null, tr(`routes.modes.${item.mode}`), tr('routes.stopCount', { count: item.route_stops.length }), item.route_stops.length > 1 ? formatDistance(totalDistance(item.route_stops), locale) : null]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}
