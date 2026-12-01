import { INTERACTION_LIMITS } from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, SectionList, View } from 'react-native';
import { InlineMessage, Text, TextField } from '../components/ui';
import { PLACE_FOCUS_ZOOM, useMapFocus } from '../features/map/focusStore';
import { categoryColor } from '../features/map/markers';
import { CatalogIcon } from '../features/places/CatalogIcon';
import { formatDistance } from '../features/places/geo';
import {
  regionZoom,
  useNearbyPlaces,
  useSearchPlaces,
  useSearchRegions,
  type PlaceHit,
  type RegionHit,
} from '../features/places/interactions';
import { errorKey } from '../lib/errors';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import { useTheme } from '../theme';

type Row = { kind: 'place'; hit: PlaceHit } | { kind: 'region'; hit: RegionHit };

const parseCoord = (v: string | undefined, max: number) => {
  const n = v === undefined ? NaN : Number(v);
  return Number.isFinite(n) && Math.abs(n) <= max ? n : null;
};

/** Search own places + regions; with an empty query shows places near the user (or the map centre). */
export default function Search() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const params = useLocalSearchParams<{ lng?: string; lat?: string; from?: string }>();
  const lng = parseCoord(params.lng, 180);
  const lat = parseCoord(params.lat, 90);
  const near = lng !== null && lat !== null ? { lng, lat } : null;
  const fromMe = params.from === 'me';
  const [text, setText] = useState('');
  const query = useDebouncedValue(text.trim(), 350);
  const searching = query.length >= INTERACTION_LIMITS.searchQueryMin;
  const places = useSearchPlaces(query, near);
  const regions = useSearchRegions(query, near);
  const nearby = useNearbyPlaces(searching ? null : near);
  const focus = useMapFocus((s) => s.focus);
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;

  const open = (row: Row) => {
    if (row.kind === 'place') focus({ center: [row.hit.lng, row.hit.lat], zoom: PLACE_FOCUS_ZOOM, placeId: row.hit.id });
    else focus({ center: [row.hit.lng, row.hit.lat], zoom: regionZoom(row.hit) });
    router.back();
  };

  const sections = searching
    ? [
        { key: 'places', title: tr('search.places'), data: (places.data ?? []).map((hit): Row => ({ kind: 'place', hit })) },
        { key: 'regions', title: tr('search.regions'), data: (regions.data ?? []).map((hit): Row => ({ kind: 'region', hit })) },
      ]
    : [{ key: 'nearby', title: fromMe ? tr('search.nearMe') : tr('search.nearMap'), data: (nearby.data ?? []).map((hit): Row => ({ kind: 'place', hit })) }];

  const status = (key: string) => {
    const q = key === 'places' ? places : key === 'regions' ? regions : nearby;
    if (q.isError) return <InlineMessage tone="danger" text={tr(key === 'regions' ? 'search.regionsError' : errorKey(q.error))} />;
    if (q.isFetching && !q.data) return <ActivityIndicator color={t.colors.primary} style={{ alignSelf: 'flex-start' }} />;
    if (q.isSuccess && q.data.length === 0) return <Text tone="secondary">{tr(key === 'nearby' ? 'search.nearbyEmpty' : 'search.noResults')}</Text>;
    return null;
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <View style={{ padding: t.spacing.md, paddingBottom: t.spacing.xs }}>
        <TextField
          label={tr('search.label')}
          placeholder={tr('search.placeholder')}
          value={text}
          onChangeText={setText}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          maxLength={INTERACTION_LIMITS.searchQueryMax}
        />
        {!near && !searching ? <Text tone="secondary">{tr('search.noLocation')}</Text> : null}
      </View>
      <SectionList
        sections={sections}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: t.spacing.md, paddingBottom: t.spacing.xl, gap: t.spacing.xs }}
        keyExtractor={(row, i) => (row.kind === 'place' ? row.hit.id : `r-${i}-${row.hit.lng}-${row.hit.lat}`)}
        renderSectionHeader={({ section }) => (
          <View style={{ paddingTop: t.spacing.md, gap: t.spacing.xs, backgroundColor: t.colors.background }}>
            <Text variant="heading" accessibilityRole="header">
              {section.title}
            </Text>
            {status(section.key)}
          </View>
        )}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => open(item)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.spacing.sm,
              padding: t.spacing.sm,
              minHeight: 56,
              borderRadius: t.radius.card,
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.border,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            {item.kind === 'place' ? (
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: categoryColor(item.hit.category), alignItems: 'center', justifyContent: 'center' }}>
                <CatalogIcon subcategory={item.hit.subcategory} size={18} color="#FFFFFF" />
              </View>
            ) : (
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
                <MapPin size={18} color={t.colors.textSecondary} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {item.hit.name}
              </Text>
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                {item.kind === 'place'
                  ? [tr(`subcategories.${item.hit.subcategory}`), item.hit.distance_m !== null ? formatDistance(item.hit.distance_m, locale) : null]
                      .filter(Boolean)
                      .join(' · ')
                  : (item.hit.context ?? '')}
              </Text>
            </View>
          </Pressable>
        )}
        ListFooterComponent={
          searching ? (
            <Text variant="caption" tone="secondary" style={{ marginTop: t.spacing.md }}>
              {tr('search.attribution')}
            </Text>
          ) : undefined
        }
      />
    </View>
  );
}
