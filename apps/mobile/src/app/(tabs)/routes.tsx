import { router } from 'expo-router';
import { Route } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { Button, EmptyState, ErrorState, LoadingState, Text } from '../../components/ui';
import { useMyRoutes } from '../../features/routes/api';
import { emptyDraft, useRouteDraft } from '../../features/routes/draftStore';
import { totalDistance } from '../../features/routes/routeGeo';
import { formatDistance } from '../../features/places/geo';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

export default function RoutesTab() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const routes = useMyRoutes();
  const start = useRouteDraft((s) => s.start);
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;
  const newRoute = () => {
    start(emptyDraft());
    router.push('/route-edit');
  };
  if (routes.isPending) return <LoadingState />;
  if (routes.isError) return <ErrorState messageKey={errorKey(routes.error)} onRetry={() => void routes.refetch()} />;
  return (
    <FlatList
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={{ padding: t.spacing.md, gap: t.spacing.sm }}
      data={routes.data}
      keyExtractor={(r) => r.id}
      ListHeaderComponent={<Button label={tr('routes.new')} onPress={newRoute} />}
      ListEmptyComponent={<EmptyState icon={Route} title={tr('routes.emptyTitle')} body={tr('routes.emptyBody')} />}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/route/[id]', params: { id: item.id } })}
          style={({ pressed }) => ({ padding: t.spacing.md, gap: t.spacing.xxs, borderRadius: t.radius.card, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, opacity: pressed ? 0.85 : 1 })}
        >
          <Text variant="bodyStrong">{item.title}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
            <Text variant="caption" tone="secondary">
              {[tr(`routes.modes.${item.mode}`), tr('routes.stopCount', { count: item.route_stops.length }), item.route_stops.length > 1 ? formatDistance(totalDistance(item.route_stops), locale) : null]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}
