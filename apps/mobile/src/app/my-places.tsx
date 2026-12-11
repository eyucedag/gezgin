import { localeTag } from '../lib/i18n';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Bookmark, CircleCheck, Navigation, Route } from 'lucide-react-native';
import { Alert } from 'react-native';
import { useJourneys } from '../features/journeys/store';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { EmptyState, ErrorState, LoadingState, Text, useRefreshControl, READABLE, cardShadow } from '../components/ui';
import { PLACE_FOCUS_ZOOM, useMapFocus } from '../features/map/focusStore';
import { categoryColor } from '../features/map/markers';
import { CatalogIcon } from '../features/places/CatalogIcon';
import { useMyPlaces, type MyListKind } from '../features/places/interactions';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

export default function MyPlaces() {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const { t: tr, i18n } = useTranslation();
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind: MyListKind = params.kind === 'visited' ? 'visited' : 'saved';
  const list = useMyPlaces(kind);
  const focus = useMapFocus((s) => s.focus);
  const journey = useJourneys((s) => s.active);
  const addJourneyStop = useJourneys((s) => s.addStop);
  const journeyOn = !!journey && journey.status !== 'finished';
  const title = kind === 'saved' ? tr('myPlaces.saved') : tr('myPlaces.visited');
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium' });

  const body = list.isPending ? (
    <LoadingState />
  ) : list.isError ? (
    <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />
  ) : list.data.length === 0 ? (
    <EmptyState icon={kind === 'saved' ? Bookmark : CircleCheck} title={title} body={tr(kind === 'saved' ? 'myPlaces.savedEmpty' : 'myPlaces.visitedEmpty')} />
  ) : (
    <FlatList
      refreshControl={refreshControl}
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm }, READABLE]}
      data={list.data}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityHint={tr('myPlaces.openOnMap')}
          onPress={() => {
            focus({ center: [item.lng, item.lat], zoom: PLACE_FOCUS_ZOOM, placeId: item.id });
            router.navigate('/');
          }}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: t.spacing.sm,
            padding: t.spacing.sm,
            minHeight: 56,
            borderRadius: t.radius.card,
            backgroundColor: t.colors.surface,
            // Category colour stripe on the left (map category palette).
            borderLeftWidth: 4,
            borderLeftColor: categoryColor(item.category),
            opacity: pressed ? 0.85 : 1,
            ...cardShadow(t.scheme),
          })}
        >
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: categoryColor(item.category), alignItems: 'center', justifyContent: 'center' }}>
            <CatalogIcon subcategory={item.subcategory} size={18} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {item.name}
            </Text>
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {tr(`subcategories.${item.subcategory}`)} · {fmt.format(new Date(item.at))}
            </Text>
          </View>
          {kind === 'saved' ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('myPlaces.addToRoute')}
                hitSlop={8}
                onPress={() => router.push({ pathname: '/route-pick', params: { placeId: item.id, name: item.name, lng: String(item.lng), lat: String(item.lat) } })}
                style={{ padding: t.spacing.xs }}
              >
                <Route size={22} color={t.colors.primary} />
              </Pressable>
              {journeyOn ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr('myPlaces.addToJourney')}
                  hitSlop={8}
                  onPress={() => {
                    addJourneyStop({ lng: item.lng, lat: item.lat });
                    Alert.alert(tr('myPlaces.addedToJourney', { name: item.name }));
                  }}
                  style={{ padding: t.spacing.xs }}
                >
                  <Navigation size={22} color={t.colors.primary} />
                </Pressable>
              ) : null}
            </>
          ) : null}
        </Pressable>
      )}
    />
  );
  return (
    <>
      <Stack.Screen options={{ title }} />
      {body}
    </>
  );
}
