import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Bookmark, CircleCheck } from 'lucide-react-native';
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
  const title = kind === 'saved' ? tr('myPlaces.saved') : tr('myPlaces.visited');
  const fmt = new Intl.DateTimeFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { dateStyle: 'medium' });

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
