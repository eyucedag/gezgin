import { localeTag } from '../lib/i18n';
import { INTERACTION_LIMITS, googleMapsPlaceName, isShortMapsLink, parsePointInput } from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { MapPin, Star } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, SectionList, View } from 'react-native';
import { Button, Chip, InlineMessage, Text, TextField, useRefreshControl, READABLE, cardShadow } from '../components/ui';
import { PLACE_FOCUS_ZOOM, useMapFocus } from '../features/map/focusStore';
import { categoryColor } from '../features/map/markers';
import { CatalogIcon } from '../features/places/CatalogIcon';
import { GeoSearchError, resolveShortMapsLink, useGeoSearch, useSearchPin, type GeoHit } from '../features/geocode/photon';
import { sortPlaceHits, useNearbyPlaces, useSearchPlaces, type PlaceHit, type PlaceSort } from '../features/places/interactions';
import { errorKey } from '../lib/errors';
import { addSearchedPoint } from '../features/routes/draftStore';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import { useTheme } from '../theme';

const parseCoord = (v: string | undefined, max: number) => {
  const n = v === undefined ? NaN : Number(v);
  return Number.isFinite(n) && Math.abs(n) <= max ? n : null;
};

/** Search our own places; with an empty query shows places near the user (or the map centre). */
export default function Search() {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const { t: tr } = useTranslation();
  const params = useLocalSearchParams<{ lng?: string; lat?: string; from?: string; routePick?: string }>();
  // Opened from the route editor's map picker: a chosen result becomes the route point.
  const routePick = params.routePick === '1' || params.routePick === 'editor';
  const lng = parseCoord(params.lng, 180);
  const lat = parseCoord(params.lat, 90);
  const near = lng !== null && lat !== null ? { lng, lat } : null;
  const fromMe = params.from === 'me';
  const [text, setText] = useState('');
  const query = useDebouncedValue(text.trim(), 350);
  const searching = query.length >= INTERACTION_LIMITS.searchQueryMin;
  const places = useSearchPlaces(query, near);
  const nearby = useNearbyPlaces(searching ? null : near);
  const focus = useMapFocus((s) => s.focus);
  const [sortChoice, setSortChoice] = useState<PlaceSort | null>(null);
  const sortOptions: PlaceSort[] = [...(searching ? (['relevance'] as const) : []), ...(near ? (['distance'] as const) : []), 'rating', 'reviews'];
  const sort: PlaceSort = sortChoice && sortOptions.includes(sortChoice) ? sortChoice : (sortOptions[0] ?? 'rating');

  // Coordinates or a Google Maps link typed/pasted into the box: show that exact point.
  const typed = text.trim();
  const point = parsePointInput(typed);
  const shortLink = !point && isShortMapsLink(typed);
  const [linkState, setLinkState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const geo = useGeoSearch(searching && !point && !shortLink && !/^https?:/i.test(query) ? query : '');
  const setPin = useSearchPin((s) => s.setPin);
  const toRoute = (p: { name: string; placeId: string | null; lng: number; lat: number }) => {
    addSearchedPoint(p);
    // From the editor: back to it; from the map picker: the editor opens in place of the search.
    if (params.routePick === 'editor') router.back();
    else router.replace('/route-edit');
  };
  const openGeo = (hit: GeoHit) => {
    if (routePick) return toRoute({ name: hit.name, placeId: null, lng: hit.lng, lat: hit.lat });
    setPin({ name: hit.name, area: hit.area, lng: hit.lng, lat: hit.lat });
    focus({ center: [hit.lng, hit.lat], zoom: hit.zoom });
    router.back();
  };

  const showPoint = async () => {
    let p = point;
    let name = googleMapsPlaceName(typed);
    if (!p && shortLink) {
      setLinkState('loading');
      const full = await resolveShortMapsLink(typed);
      p = full ? parsePointInput(full) : null;
      name = full ? googleMapsPlaceName(full) : null;
      setLinkState(p ? 'idle' : 'failed');
    }
    if (!p) return;
    const label = `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;
    if (routePick) return toRoute({ name: name ?? label, placeId: null, lng: p.lng, lat: p.lat });
    setPin({ name: name ?? tr('search.pointName'), area: label, lng: p.lng, lat: p.lat });
    focus({ center: [p.lng, p.lat], zoom: PLACE_FOCUS_ZOOM });
    router.back();
  };

  const open = (hit: PlaceHit) => {
    if (routePick) return toRoute({ name: hit.name, placeId: hit.id, lng: hit.lng, lat: hit.lat });
    setPin(null);
    focus({ center: [hit.lng, hit.lat], zoom: PLACE_FOCUS_ZOOM, placeId: hit.id });
    router.back();
  };

  const sections = searching
    ? [{ key: 'places', title: tr('search.places'), data: sortPlaceHits(places.data ?? [], sort) }]
    : [{ key: 'nearby', title: fromMe ? tr('search.nearMe') : tr('search.nearMap'), data: sortPlaceHits(nearby.data ?? [], sort) }];

  const status = (key: string) => {
    const q = key === 'places' ? places : nearby;
    if (q.isError) return <InlineMessage tone="danger" text={tr(errorKey(q.error))} />;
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
        {routePick ? <Text tone="secondary">{tr('routes.searchPointHint')}</Text> : null}
        {!near && !searching ? <Text tone="secondary">{tr('search.noLocation')}</Text> : null}
        {!point && !shortLink ? (
          <Text variant="caption" tone="secondary">
            {tr('search.pointHint')}
          </Text>
        ) : null}
        {point || shortLink ? (
          <View style={{ gap: t.spacing.xs, marginTop: t.spacing.xs }}>
            <Button
              label={point ? tr('search.showPoint', { lat: point.lat.toFixed(5), lng: point.lng.toFixed(5) }) : tr('search.showLink')}
              loading={linkState === 'loading'}
              onPress={() => void showPoint()}
            />
            {linkState === 'failed' ? <InlineMessage tone="danger" text={tr('search.linkFailed')} /> : null}
          </View>
        ) : null}
      </View>
      <SectionList
        refreshControl={refreshControl}
        sections={sections}
        keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        contentContainerStyle={[{ paddingHorizontal: t.spacing.md, paddingBottom: t.spacing.xl, gap: t.spacing.xs }, READABLE]}
        keyExtractor={(hit) => hit.id}
        renderSectionHeader={({ section }) => (
          <View style={{ paddingTop: t.spacing.md, gap: t.spacing.xs, backgroundColor: t.colors.background }}>
            <Text variant="heading" accessibilityRole="header">
              {section.title}
            </Text>
            {status(section.key)}
            {section.data.length > 1 ? (
              <View accessibilityLabel={tr('search.sortLabel')} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
                {sortOptions.map((o) => (
                  <Chip key={o} label={tr(`search.sort.${o}`)} selected={sort === o} onToggle={() => setSortChoice(o)} />
                ))}
              </View>
            ) : null}
          </View>
        )}
        ListFooterComponent={
          searching ? (
            <View style={{ paddingTop: t.spacing.md, gap: t.spacing.xs }}>
              <Text variant="heading" accessibilityRole="header">
                {tr('search.locations')}
              </Text>
              {geo.isError ? <InlineMessage
                  tone="danger"
                  text={tr('search.locationsError', { code: geo.error instanceof GeoSearchError ? geo.error.status : tr('search.noConnection') })}
                /> : null}
              {geo.isFetching && !geo.data ? <ActivityIndicator color={t.colors.primary} style={{ alignSelf: 'flex-start' }} /> : null}
              {geo.isSuccess && geo.data.length === 0 ? <Text tone="secondary">{tr('search.noResults')}</Text> : null}
              {(geo.data ?? []).map((hit) => (
                <Pressable
                  key={hit.id}
                  accessibilityRole="button"
                  onPress={() => openGeo(hit)}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: t.spacing.sm,
                    padding: t.spacing.sm,
                    minHeight: 56,
                    borderRadius: t.radius.card,
                    backgroundColor: t.colors.surface,
                    opacity: pressed ? 0.85 : 1,
                    ...cardShadow(t.scheme),
                  })}
                >
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: t.colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
                    <MapPin size={18} color={t.colors.textSecondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStrong" numberOfLines={1}>
                      {hit.name}
                    </Text>
                    {hit.area ? (
                      <Text variant="caption" tone="secondary" numberOfLines={1}>
                        {hit.area}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
              {geo.data && geo.data.length > 0 ? (
                <Text variant="caption" tone="secondary">
                  {tr('search.locationsSource')}
                </Text>
              ) : null}
            </View>
          ) : undefined
        }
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
              opacity: pressed ? 0.85 : 1, ...cardShadow(t.scheme) })}
          >
            <View style={{ width: 56, height: 56, borderRadius: t.radius.button, overflow: 'hidden', backgroundColor: categoryColor(item.category), alignItems: 'center', justifyContent: 'center' }}>
              {item.thumbUrl ? (
                <Image source={{ uri: item.thumbUrl }} style={{ width: 56, height: 56 }} contentFit="cover" transition={120} accessibilityIgnoresInvertColors />
              ) : (
                <CatalogIcon subcategory={item.subcategory} size={22} color="#FFFFFF" />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {item.name}
              </Text>
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                {tr(`subcategories.${item.subcategory}`)}
              </Text>
              {item.rating_count > 0 && item.rating_avg !== null ? (
                <View
                  accessible
                  accessibilityLabel={tr('search.ratingA11y', { avg: item.rating_avg.toLocaleString(localeTag()), count: item.rating_count })}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
                >
                  <Star size={12} color={t.colors.warning} fill={t.colors.warning} />
                  <Text variant="caption" tone="secondary">
                    {tr('search.rating', { avg: item.rating_avg.toLocaleString(localeTag(), { minimumFractionDigits: 1 }), count: item.rating_count })}
                  </Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}
