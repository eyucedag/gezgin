import { localeTag } from '../../lib/i18n';
import { GuestPrompt } from '../auth/GuestPrompt';
import { useIsGuest } from '../auth/authStore';
import { AmenityList, amenitiesOf, isAmenity } from './amenities';
import { ATTRIBUTE_DEFS, OFFICIAL_SOURCE_KINDS, attributesForAll, type SourceKind } from '@gezgin/shared';
import { BadgeCheck, ExternalLink, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, Animated, Linking, PanResponder, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, InlineMessage, Text, READABLE, sheetShadow } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import type { UserLocation } from '../map/bridge';
import { categoryColor } from '../map/markers';
import { useArchivePlace, usePlaceDetail, type PlaceDetail } from './api';
import { CatalogIcon } from './CatalogIcon';
import { PlacePhotos } from '../photos/PlacePhotos';
import { PlaceActions } from './PlaceActions';
import { PlaceInfo } from './PlaceInfo';
import { RatingSummary, ReviewSection } from './PlaceCommunity';

type Snap = 'half' | 'full';

export interface PlaceSheetProps {
  placeId: string | null;
  userLocation: UserLocation | null;
  isAdmin: boolean;
  /** Height of the map area the sheet lives in (measured by the screen); the sheet never grows past it. */
  availableHeight: number;
  onClose: () => void;
}

/** Bottom sheet for place details (built on Animated + PanResponder; no extra dependencies). */
export function PlaceSheet(props: PlaceSheetProps) {
  // Remount per place so the sheet always opens fresh at half height.
  if (!props.placeId || props.availableHeight <= 0) return null;
  return <PlaceSheetInner key={props.placeId} {...props} placeId={props.placeId} />;
}

function PlaceSheetInner({ placeId, userLocation, isAdmin, availableHeight, onClose }: PlaceSheetProps & { placeId: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const insets = useSafeAreaInsets();
  // Leave a strip of map visible above the fully open sheet so it is always clear how to get back.
  const sheetHeight = Math.round(availableHeight - 24);
  const offsets = useMemo(() => ({ full: 0, half: Math.round(sheetHeight * 0.5), hidden: sheetHeight }), [sheetHeight]);
  const [translateY] = useState(() => new Animated.Value(offsets.hidden));
  const [snap, setSnap] = useState<Snap>('half');
  const position = useRef<Snap | 'hidden'>('half');

  const animateTo = useCallback(
    (to: Snap | 'hidden', done?: () => void) => {
      position.current = to;
      if (to !== 'hidden') setSnap(to);
      Animated.spring(translateY, { toValue: offsets[to], useNativeDriver: true, bounciness: 0, speed: 18 }).start(() => done?.());
    },
    [offsets, translateY],
  );

  useEffect(() => {
    Animated.spring(translateY, { toValue: offsets.half, useNativeDriver: true, bounciness: 0, speed: 18 }).start();
  }, [offsets.half, translateY]);

  const close = () => animateTo('hidden', onClose);

  // The handlers read `position` only during gestures, never while rendering (compiler false positive).
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6,
      onPanResponderMove: (_, g) => {
        const base = offsets[position.current === 'full' ? 'full' : 'half'];
        translateY.setValue(Math.max(0, base + g.dy));
      },
      onPanResponderRelease: (_, g) => {
        const from = position.current === 'full' ? 'full' : 'half';
        if (g.dy > 90 || g.vy > 1.2) animateTo(from === 'full' ? 'half' : 'hidden', from === 'full' ? undefined : onClose);
        else if (g.dy < -60 || g.vy < -1.2) animateTo('full');
        else animateTo(from);
      },
    }),
  );

  return (
    <Animated.View
      accessibilityViewIsModal={false}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: sheetHeight,
        transform: [{ translateY }],
        backgroundColor: t.colors.surface,
        borderTopLeftRadius: t.radius.sheet,
        borderTopRightRadius: t.radius.sheet,
        ...sheetShadow,
      }}
    >
      {/* Tall enough for the close button's whole box (top 8 + 40), so scrolled content never slides under it. */}
      <View {...pan.panHandlers} style={{ paddingTop: t.spacing.xs, paddingHorizontal: t.spacing.md, minHeight: t.spacing.xs + 40 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('place.expand')}
          onPress={() => animateTo(snap === 'half' ? 'full' : 'half')}
          style={{ alignSelf: 'center', padding: t.spacing.xs }}
        >
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: t.colors.border }} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('place.close')}
          onPress={close}
          hitSlop={8}
          style={{ position: 'absolute', right: t.spacing.md, top: t.spacing.xs, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
        >
          <X size={22} color={t.colors.textSecondary} />
        </Pressable>
      </View>
      <PlaceContent
        placeId={placeId}
        userLocation={userLocation}
        isAdmin={isAdmin}
        bottomPadding={insets.bottom + (snap === 'half' ? offsets.half : 0) + t.spacing.lg}
        onArchived={close}
      />
    </Animated.View>
  );
}

function PlaceContent({
  placeId,
  userLocation,
  isAdmin,
  bottomPadding,
  onArchived,
}: {
  placeId: string;
  userLocation: UserLocation | null;
  isAdmin: boolean;
  bottomPadding: number;
  onArchived: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const detail = usePlaceDetail(placeId);

  if (detail.isPending)
    return (
      <View style={{ padding: t.spacing.xl, alignItems: 'center' }} accessibilityLabel={tr('place.loading')}>
        <ActivityIndicator color={t.colors.primary} />
      </View>
    );
  if (detail.isError)
    return (
      <View style={{ padding: t.spacing.md }}>
        <InlineMessage tone="danger" text={tr(errorKey(detail.error))} />
      </View>
    );
  if (!detail.data)
    return (
      <View style={{ padding: t.spacing.md }}>
        <InlineMessage tone="secondary" text={tr('place.notFound')} />
      </View>
    );
  return (
    <ScrollView contentContainerStyle={[{ paddingHorizontal: t.spacing.md, paddingBottom: bottomPadding, gap: t.spacing.md }, READABLE]}>
      <PlaceBody place={detail.data} userLocation={userLocation} isAdmin={isAdmin} onArchived={onArchived} />
    </ScrollView>
  );
}

function PlaceBody({
  place,
  userLocation,
  isAdmin,
  onArchived,
}: {
  place: PlaceDetail;
  userLocation: UserLocation | null;
  isAdmin: boolean;
  onArchived: () => void;
}) {
  const t = useTheme();
  const guest = useIsGuest();
  const { t: tr, i18n } = useTranslation();
  const archive = useArchivePlace();
  const color = categoryColor(place.category);
  const locale = localeTag(i18n.language);
  const attrDefs = attributesForAll([place.subcategory, ...place.extra_subcategories]);
  const attrs = attrDefs.filter((d) => !isAmenity(d.key) && place.attributes[d.key] !== undefined);
  const amenities = amenitiesOf(place.attributes);
  const verified = place.verification_level === 'official';

  const attrValue = (key: string, value: string | boolean) => {
    const def = ATTRIBUTE_DEFS.find((d) => d.key === key);
    if (!def) return String(value);
    if (def.type === 'text') return String(value);
    return tr(`attributes.${key}.options.${String(value)}`);
  };

  const confirmArchive = () =>
    Alert.alert(tr('place.archiveConfirmTitle'), tr('place.archiveConfirmBody'), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('place.archiveConfirm'), style: 'destructive', onPress: () => archive.mutate(place.id, { onSuccess: onArchived }) },
    ]);

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, paddingRight: 40 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
          <CatalogIcon subcategory={place.subcategory} size={22} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="title" accessibilityRole="header">
            {place.name}
          </Text>
          <Text tone="secondary">
            {tr(`subcategories.${place.subcategory}`)} · {tr(`categories.${place.category}`)}
          </Text>
          {place.extra_subcategories.length > 0 ? (
            <Text variant="caption" tone="secondary">
              {tr('place.alsoIn', { list: place.extra_subcategories.map((x) => tr(`subcategories.${x}`)).join(', ') })}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs, alignItems: 'center' }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: t.spacing.xxs,
            paddingHorizontal: t.spacing.sm,
            paddingVertical: t.spacing.xxs,
            borderRadius: t.radius.chip,
            borderWidth: 1,
            borderColor: verified ? t.colors.success : t.colors.border,
          }}
        >
          {verified ? <BadgeCheck size={16} color={t.colors.success} /> : null}
          <Text variant="label" tone={verified ? 'success' : 'secondary'}>
            {tr(`verification.${place.verification_level}`)}
          </Text>
        </View>
      </View>

      <RatingSummary placeId={place.id} />

      {guest ? <GuestPrompt compact /> : <PlaceActions placeId={place.id} name={place.name} lat={place.lat} lng={place.lng} />}

      {place.approximate ? <InlineMessage tone="secondary" text={tr('place.approximate')} /> : null}

      <Text tone={place.description ? 'primary' : 'secondary'}>{place.description || tr('place.noDescription')}</Text>

      <AmenityList keys={amenities} />

      <PlaceInfo place={place} guest={guest} isAdmin={isAdmin} />

      {attrs.length > 0 ? (
        <View style={{ gap: t.spacing.xs }}>
          <Text variant="heading">{tr('place.details')}</Text>
          {attrs.map((d) => {
            const v = place.attributes[d.key];
            return v === undefined ? null : (
              <View key={d.key} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: t.spacing.md }}>
                <Text tone="secondary">{tr(`attributes.${d.key}.label`)}</Text>
                {d.key === 'phone' && typeof v === 'string' ? (
                  // Emergency places: the number is a call link.
                  <Text
                    accessibilityRole="link"
                    onPress={() => void Linking.openURL(`tel:${v.replace(/[^0-9+]/g, '')}`)}
                    style={{ flexShrink: 1, textAlign: 'right', color: t.colors.primary, textDecorationLine: 'underline' }}
                  >
                    {v}
                  </Text>
                ) : (
                  <Text style={{ flexShrink: 1, textAlign: 'right' }}>{attrValue(d.key, v)}</Text>
                )}
              </View>
            );
          })}
        </View>
      ) : null}

      {guest ? null : <PlacePhotos placeId={place.id} placeName={place.name} />}

      <ReviewSection placeId={place.id} name={place.name} />

      <View style={{ gap: t.spacing.xs }}>
        <Text variant="heading">{tr('place.sources')}</Text>
        {place.sources.map((s, i) => {
          const official = OFFICIAL_SOURCE_KINDS.includes(s.kind as SourceKind);
          return (
            <View key={`${s.kind}-${i}`} style={{ gap: t.spacing.xxs }}>
              <Text variant="label" tone={official ? 'success' : 'secondary'}>
                {tr(`sourceKinds.${s.kind}`)}
              </Text>
              {s.name ? <Text>{s.name}</Text> : null}
              {s.url && s.url.startsWith('https://') ? (
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={tr('place.openSource')}
                  onPress={() => void Linking.openURL(s.url ?? '')}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs, minHeight: t.minTouchTarget }}
                >
                  <ExternalLink size={16} color={t.colors.primary} />
                  <Text tone="brand" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {s.url.replace(/^https:\/\//, '')}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
        {place.last_verified_at ? (
          <Text variant="caption" tone="secondary">
            {tr('place.lastVerified', { date: new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(place.last_verified_at)) })}
          </Text>
        ) : null}
      </View>

      {guest ? null : (
      <Button
        label={tr('placeReport.open')}
        variant="ghost"
        onPress={() => router.push({ pathname: '/place-report', params: { id: place.id, name: place.name } })}
      />
      )}

      {isAdmin ? (
        <View style={{ gap: t.spacing.xs }}>
          {archive.error ? <InlineMessage tone="danger" text={tr(errorKey(archive.error))} /> : null}
          <Button label={tr('place.archive')} variant="danger" loading={archive.isPending} onPress={confirmArchive} />
        </View>
      ) : null}
    </>
  );
}
