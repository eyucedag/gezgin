import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, Text } from '../components/ui';
import { useAddPlaceToRoute, useMyRoutes } from '../features/routes/api';
import { emptyDraft, useRouteDraft } from '../features/routes/draftStore';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** "Add to route" from a place card: pick one of my routes, or start a new route with this place. */
export default function RoutePick() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { placeId, name, lng, lat } = useLocalSearchParams<{ placeId: string; name?: string; lng?: string; lat?: string }>();
  const routes = useMyRoutes();
  const add = useAddPlaceToRoute();
  const start = useRouteDraft((s) => s.start);
  if (routes.isPending) return <LoadingState />;
  if (routes.isError) return <ErrorState messageKey={errorKey(routes.error)} onRetry={() => void routes.refetch()} />;
  return (
    <Screen>
      {name ? <Text variant="heading">{name}</Text> : null}
      <Button
        label={tr('routes.newWithPlace')}
        onPress={() => {
          start({ ...emptyDraft(), stops: [{ key: 'p0', name: name ?? '', stopType: 'waypoint', placeId, lng: Number(lng), lat: Number(lat), note: '' }] });
          router.replace('/route-edit');
        }}
      />
      {routes.data.length > 0 ? <Text variant="label" tone="secondary">{tr('routes.addToExisting')}</Text> : null}
      {add.error ? <InlineMessage tone="danger" text={tr(errorKey(add.error))} /> : null}
      {routes.data.map((r) => (
        <Pressable
          key={r.id}
          accessibilityRole="button"
          disabled={add.isPending}
          onPress={() =>
            add.mutate(
              { routeId: r.id, placeId },
              {
                onSuccess: () => {
                  Alert.alert(tr('routes.added', { route: r.title }));
                  router.back();
                },
              },
            )
          }
          style={({ pressed }) => ({ padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, opacity: pressed ? 0.85 : 1 })}
        >
          <Text variant="bodyStrong">{r.title}</Text>
          <Text variant="caption" tone="secondary">
            {tr('routes.stopCount', { count: r.route_stops.length })}
          </Text>
        </Pressable>
      ))}
    </Screen>
  );
}
