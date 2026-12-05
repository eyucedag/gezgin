import { INTERACTION_LIMITS, googleMapsPlaceName, isShortMapsLink, parsePointInput } from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, SectionList, View } from 'react-native';
import { Button, InlineMessage, Text, TextField, useRefreshControl, READABLE, cardShadow } from '../components/ui';
import { PLACE_FOCUS_ZOOM, useMapFocus } from '../features/map/focusStore';
import { categoryColor } from '../features/map/markers';
import { CatalogIcon } from '../features/places/CatalogIcon';
import { formatDistance } from '../features/places/geo';
import { GeoSearchError, resolveShortMapsLink, useGeoSearch, useSearchPin, type GeoHit } from '../features/geocode/photon';
import { useNearbyPlaces, useSearchPlaces, type PlaceHit } from '../features/places/interactions';
import { errorKey } from '../lib/errors';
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
  const nearby = useNearbyPlaces(searching ? null : near);
  const focus = useMapFocus((s) => s.focus);
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;

  // Coordinates or a Google Maps link typed/pasted into the box: show that exact point.
  const typed = text.trim();
  const point = parsePointInput(typed);
  const shortLink = !point && isShortMapsLink(typed);
  const [linkState, setLinkState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const geo = useGeoSearch(searching && !point && !shortLink && !/^https?:/i.test(query) ? query : '');
  const setPin = useSearchPin((s) => s.setPin);
  const openGeo = (hit: GeoHit) => {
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
    setPin({ name: name ?? tr('search.pointName'), area: label, lng: p.lng, lat: p.lat });
    focus({ center: [p.lng, p.lat], zoom: PLACE_FOCUS_ZOOM });
    router.back();
  };

  const open = (hit: PlaceHit) => {
    setPin(null);
    focus({ center: [hit.lng, hit.lat], zoom: PLACE_FOCUS_ZOOM, placeId: hit.id });
    router.back();
  };

  const sections = searching
    ? [{ key: 'places', title: tr('search.places'), data: places.data ?? [] }]
    : [{ key: 'nearby', title: fromMe ? tr('search.nearMe') : tr('search.nearMap'), data: nearby.data ?? [] }];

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
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: categoryColor(item.category), alignItems: 'center', justifyContent: 'center' }}>
              <CatalogIcon subcategory={item.subcategory} size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {item.name}
              </Text>
              <Text variant="caption" tone="secondary" numberOfLines={1}>
                {[tr(`subcategories.${item.subcategory}`), item.distance_m !== null ? formatDistance(item.distance_m, locale) : null]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}
