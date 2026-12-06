import { GuestPrompt } from '../../features/auth/GuestPrompt';
import { useIsGuest } from '../../features/auth/authStore';
import { subcategoryBySlug } from '@gezgin/shared';
import { router, useIsFocused } from 'expo-router';
import { Cross, Crosshair, TriangleAlert, LocateFixed, MapPinPlus, Minus, Navigation2, Plus, Search, Siren } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { Button, IconButton, InlineMessage, Text, cardShadow, floatCardShadow } from '../../components/ui';
import { MapView, type MapViewHandle } from '../../features/map/MapView';
import { SearchPinCard } from '../../features/geocode/SearchPinCard';
import { useSearchPin } from '../../features/geocode/photon';
import { useMapCenter, useMapFocus, type MapFocus } from '../../features/map/focusStore';
import { INFO_STRIP_HEIGHT, MapInfoStrip } from '../../features/tools/MapInfoStrip';
import type { MapDensityPoint, MapFriend } from '../../features/map/bridge';
import { topSeverity, useAreaAlerts } from '../../features/alerts/api';
import { avatarPublicUrl } from '../../features/profile/api';
import { EmergencyPointCard } from '../../features/emergencyPoints/EmergencyPointCard';
import { EMERGENCY_MIN_ZOOM, useEmergencyPoints, useIsModerator } from '../../features/emergencyPoints/api';
import { useRouteDraft } from '../../features/routes/draftStore';
import { useSharedWithMe } from '../../features/sharing/api';
import { DEFAULT_CAMERA, LOCATE_ZOOM, MAP_STYLE_URL } from '../../features/map/config';
import { LocationPermissionSheet } from '../../features/map/LocationPermissionSheet';
import { useCurrentLocation, type LocationStatus } from '../../features/map/useCurrentLocation';
import { useIsAdmin, usePlaceAmenitiesInView, usePlacesInView } from '../../features/places/api';
import { DENSITY_MAX_ZOOM, filterDensity, usePlacesDensity } from '../../features/places/density';

import { CategoryRail, SubcategoryChips } from '../../features/places/CategoryRail';
import { applyAmenityFilter, applyFilters, usePlaceFilters, withOpenPlace } from '../../features/places/filterStore';
import { quantizeBbox, type Bbox } from '../../features/places/geo';
import { PlaceSheet } from '../../features/places/PlaceSheet';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { ChatPickBar } from '../../features/messages/ChatPickBar';
import { useChatLocationPick } from '../../features/messages/pickStore';

const NO_DENSITY: MapDensityPoint[] = [];

const STATUS_MESSAGE: Partial<Record<LocationStatus, string>> = {
  denied: 'map.location.denied',
  blocked: 'map.location.blocked',
  unavailable: 'map.location.unavailable',
};

const subcategoryCategory = (slug: string) => subcategoryBySlug(slug)?.category;

export default function MapTab() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const mapRef = useRef<MapViewHandle>(null);
  const [mapState, setMapState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [bbox, setBbox] = useState<Bbox | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [areaHeight, setAreaHeight] = useState(0);
  const [bearing, setBearing] = useState(0);
  // Picking a stop for the route being edited (set by the route editor).
  const routePicking = useRouteDraft((s) => s.picking);
  const stopCount = useRouteDraft((s) => s.draft.stops.length);
  // A chat waiting for a location picked on the map.
  const chatPick = useChatLocationPick((s) => s.target);
  const center = useRef<[number, number]>(DEFAULT_CAMERA.center);
  const isFocused = useIsFocused();
  const guest = useIsGuest();
  const [guestHint, setGuestHint] = useState(false);
  const { status, location, locate, autoLocate, requestPermission, dismiss } = useCurrentLocation(isFocused);
  // First map load: go to my location (once per app start; a search / saved-place focus takes priority).
  const autoLocated = useRef(false);
  const isAdmin = useIsAdmin();
  const searchPin = useSearchPin((s) => s.pin);
  const clearSearchPin = useSearchPin((s) => s.setPin);
  const [zoom, setZoom] = useState(0);
  // Zoomed out: a server-side density summary (heat layer); zoomed in: single places.
  const dense = zoom < DENSITY_MAX_ZOOM;
  const places = usePlacesInView(dense ? null : bbox);
  const { categories, subcategories, amenities } = usePlaceFilters();
  const densityQuery = usePlacesDensity(bbox, zoom, dense && categories.length > 0);
  const densityPoints = useMemo(
    () => (dense ? filterDensity(densityQuery.data ?? [], categories, subcategories, subcategoryCategory) : NO_DENSITY),
    [dense, densityQuery.data, categories, subcategories],
  );
  const amenityData = usePlaceAmenitiesInView(dense ? null : bbox, amenities.length > 0 && !guest);
  const message = STATUS_MESSAGE[status];

  // Base-map (OpenStreetMap) places for the chosen categories, drawn with the map's own icons.

  const visiblePlaces = useMemo(
    () =>
      dense
        ? []
        : withOpenPlace(
            applyAmenityFilter(applyFilters(places.data ?? [], categories, subcategories, subcategoryCategory), amenities, amenityData.data),
            places.data ?? [],
            selectedPlace,
          ),
    [dense, places.data, categories, subcategories, amenities, amenityData.data, selectedPlace],
  );

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(dismiss, 6000);
    return () => clearTimeout(timer);
  }, [message, dismiss]);

  // Focus requests from search, saved lists and admin screens. Applied only while this tab is on screen and the
  // map is ready: a WebView in a background tab may drop injected commands (seen on device).
  const shared = useSharedWithMe();
  const friends = useMemo(
    () => (shared.data ?? []).flatMap((s) => (s.lng !== null && s.lat !== null ? [{ lng: s.lng, lat: s.lat, label: s.display_name, username: s.username, avatarUrl: avatarPublicUrl(s.avatar_path) }] : [])),
    [shared.data],
  );
  const [friend, setFriend] = useState<MapFriend | null>(null);
  // Emergency layer (hospital, police, fire …): toggled from the left button column.
  const [emergencyOn, setEmergencyOn] = useState(false);
  const isMod = useIsModerator();
  const emergencyQuery = useEmergencyPoints(bbox, emergencyOn && zoom >= EMERGENCY_MIN_ZOOM);
  const emergencyPoints = useMemo(
    () => (emergencyOn && zoom >= EMERGENCY_MIN_ZOOM ? (emergencyQuery.data ?? []).map((p) => ({ ...p, letter: tr(`emergencyLayer.letter.${p.kind}`) })) : []),
    [emergencyOn, zoom, emergencyQuery.data, tr],
  );
  // Alerts for my position and the visible map area (banner opens the list).
  const areaAlerts = useAreaAlerts(location, bbox);
  const alertList = areaAlerts.data ?? [];
  const alertLevel = topSeverity(alertList);
  const [emergencyId, setEmergencyId] = useState<string | null>(null);
  const emergencyPoint = emergencyPoints.find((e) => e.id === emergencyId) ?? null;
  const pendingFocus = useMapFocus((s) => s.pending);
  const applyFocus = useCallback((f: MapFocus | null) => {
    if (!f) return;
    setPicking(false);
    mapRef.current?.flyTo(f.center, f.zoom);
    setSelectedPlace(f.placeId ?? null);
  }, []);
  useEffect(() => {
    if (!isFocused || mapState !== 'ready' || !pendingFocus) return;
    // Short delay so the tab / modal transition has finished and the WebView is attached again.
    const timer = setTimeout(() => applyFocus(useMapFocus.getState().take()), 300);
    return () => clearTimeout(timer);
  }, [isFocused, mapState, pendingFocus, applyFocus]);

  const flyToLocation = useCallback((loc: { lng: number; lat: number } | null) => {
    if (loc) mapRef.current?.flyTo([loc.lng, loc.lat], LOCATE_ZOOM);
  }, []);

  const onCameraChange = useCallback((c: { center: [number, number]; zoom: number; bearing: number; bounds: Bbox }) => {
    center.current = c.center;
    setZoom(Math.round(c.zoom * 2) / 2);
    setBearing(Math.abs(c.bearing) < 0.5 ? 0 : c.bearing);
    useMapCenter.getState().setCenter(c.center);
    const next = quantizeBbox(c.bounds, c.zoom);
    setBbox((prev) => (prev && prev.every((v, i) => v === next[i]) ? prev : next));
  }, []);

  const openNewPlace = useCallback(([lng, lat]: [number, number]) => {
    setPicking(false);
    router.push({ pathname: '/place-new', params: { lng: String(lng), lat: String(lat) } });
  }, []);

  // Everyone signed in can add: admins publish directly, others send a suggestion for review.
  // Adding a place needs an account.
  const onLongPress = guest ? undefined : openNewPlace;

  const retry = () => {
    setMapState('loading');
    mapRef.current?.reload();
  };

  const nothingSelected = categories.length === 0;
  const filterEmpty =
    mapState === 'ready' && categories.length > 0 && (dense ? densityQuery.isSuccess && densityPoints.length === 0 : places.isSuccess && visiblePlaces.length === 0);

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }} onLayout={(e) => setAreaHeight(e.nativeEvent.layout.height)}>
      <MapView
        ref={mapRef}
        styleUrl={MAP_STYLE_URL}
        initialCenter={DEFAULT_CAMERA.center}
        initialZoom={DEFAULT_CAMERA.zoom}
        background={t.colors.background}
        userDotColor={t.colors.info}
        pinColor={t.colors.danger}
        pin={searchPin}
        clusterColor={t.colors.primary}
        language={i18n.language}
        userLocation={location}
        places={visiblePlaces}
        density={densityPoints}
        longPressEnabled={!guest}
        onReady={() => {
          setMapState('ready');
          if (autoLocated.current) return;
          autoLocated.current = true;
          void autoLocate().then((loc) => {
            if (!useMapFocus.getState().pending) flyToLocation(loc);
          });
        }}
        onError={(e) => {
          if (e.code === 'runtime') return;
          setMapState('error');
        }}
        onCameraChange={onCameraChange}
        onPlacePress={(id) => {
          setFriend(null);
          setEmergencyId(null);
          // Guests see the icons only; tapping one asks to sign in.
          if (guest) setGuestHint(true);
          else setSelectedPlace(id);
        }}
        friends={friends}
        emergency={emergencyPoints}
        onEmergencyPress={(id) => {
          setSelectedPlace(null);
          setFriend(null);
          setEmergencyId(id);
        }}
        onFriendPress={(username) => {
          setSelectedPlace(null);
          setEmergencyId(null);
          setFriend(friends.find((f) => f.username === username) ?? null);
        }}
        onLongPress={onLongPress}
      />

      {mapState === 'loading' ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
          <ActivityIndicator color={t.colors.primary} size="large" accessibilityLabel={tr('map.loading')} />
        </View>
      ) : null}

      {mapState === 'error' ? (
        <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: t.colors.background, padding: t.spacing.xl, gap: t.spacing.md }]}>
          <Text variant="heading" align="center" accessibilityRole="alert">
            {tr('map.error.title')}
          </Text>
          <Text tone="secondary" align="center">
            {tr('map.error.body')}
          </Text>
          <Button label={tr('common.retry')} variant="secondary" fullWidth={false} onPress={retry} />
        </View>
      ) : null}

      {mapState === 'ready' ? (
        <>
          <SubcategoryChips top={t.spacing.sm} />
          <CategoryRail top={t.spacing.sm} />

          <View style={[styles.controls, { left: t.spacing.md, bottom: INFO_STRIP_HEIGHT + t.spacing.lg, gap: t.spacing.sm, display: picking || routePicking || chatPick ? 'none' : 'flex' }]}>
            <Pressable
              accessibilityRole="switch"
              accessibilityState={{ checked: emergencyOn }}
              accessibilityLabel={tr('emergencyLayer.toggle')}
              onPress={() => {
                setEmergencyOn((v) => !v);
                setEmergencyId(null);
              }}
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: emergencyOn ? t.colors.danger : t.colors.border,
                backgroundColor: emergencyOn ? t.colors.danger : t.colors.surfaceRaised,
              }}
            >
              <Cross size={22} color={emergencyOn ? t.colors.textOnPrimary : t.colors.danger} />
            </Pressable>
            <IconButton icon={Siren} tone="danger" label={tr('emergency.open')} onPress={() => router.push('/emergency')} />
            {guest ? null : (
            <IconButton
              icon={Search}
              label={tr('search.open')}
              onPress={() => {
                const from = location ? 'me' : 'map';
                const [lng, lat] = location ? [location.lng, location.lat] : center.current;
                router.push({ pathname: '/search', params: { lng: String(lng), lat: String(lat), from } });
              }}
            />
            )}
            <IconButton icon={Plus} label={tr('map.zoomIn')} onPress={() => mapRef.current?.zoomBy(1)} />
            <IconButton icon={Minus} label={tr('map.zoomOut')} onPress={() => mapRef.current?.zoomBy(-1)} />
            <IconButton
              icon={MapPinPlus}
              label={tr('place.pick.start')}
              onPress={() => {
                setSelectedPlace(null);
                setPicking(true);
              }}
            />
            <IconButton
              icon={LocateFixed}
              label={tr('map.locate')}
              busy={status === 'locating'}
              onPress={() => void locate().then(flyToLocation)}
            />
          </View>

          {bearing !== 0 && !(picking || routePicking || chatPick) ? (
            /* Sits right above the compass segment of the info strip (its right third). */
            <View pointerEvents="box-none" style={{ position: 'absolute', right: 0, width: '33.34%', alignItems: 'center', bottom: INFO_STRIP_HEIGHT + t.spacing.sm }}>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('map.resetNorth')}
                onPress={() => mapRef.current?.resetNorth()}
                style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.colors.surfaceRaised, borderWidth: 1, borderColor: t.colors.border, alignItems: 'center', justifyContent: 'center' }}
              >
                {/* The arrow keeps pointing to north while the map is rotated. */}
                <View style={{ transform: [{ rotate: `${-bearing}deg` }] }}>
                  <Navigation2 size={22} color={t.colors.danger} fill={t.colors.danger} />
                </View>
              </Pressable>
            </View>
          ) : null}

          <View pointerEvents="box-none" style={{ position: 'absolute', left: 80, right: 80, bottom: INFO_STRIP_HEIGHT + t.spacing.lg, gap: t.spacing.xs }}>
            {places.isError ? <InlineMessage tone="danger" text={tr(errorKey(places.error))} /> : null}
            {alertLevel && !picking && !routePicking && !chatPick ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('alerts.bannerA11y', { count: alertList.length })}
                onPress={() =>
                  router.push({
                    pathname: '/alerts',
                    params: {
                      lng: location ? String(location.lng) : '',
                      lat: location ? String(location.lat) : '',
                      bbox: bbox ? bbox.join(',') : '',
                      clng: String(center.current[0]),
                      clat: String(center.current[1]),
                    },
                  })
                }
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: t.spacing.xs,
                  paddingHorizontal: t.spacing.sm,
                  minHeight: 40,
                  borderRadius: t.radius.chip,
                  backgroundColor: alertLevel === 'danger' ? t.colors.danger : alertLevel === 'warning' ? t.colors.warning : t.colors.primary,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                {/* Text colour paired with each fill (light and dark theme). */}
                <TriangleAlert size={16} color={alertLevel === 'danger' ? t.colors.onDanger : alertLevel === 'warning' ? t.colors.onWarning : t.colors.textOnPrimary} />
                <Text variant="label" numberOfLines={1} style={{ color: alertLevel === 'danger' ? t.colors.onDanger : alertLevel === 'warning' ? t.colors.onWarning : t.colors.textOnPrimary, flex: 1 }}>
                  {alertList.length === 1 ? (alertList[0]?.title ?? '') : tr('alerts.banner', { count: alertList.length })}
                </Text>
              </Pressable>
            ) : null}
            {emergencyOn && zoom < EMERGENCY_MIN_ZOOM ? <InlineMessage tone="secondary" text={tr('emergencyLayer.zoomIn')} /> : null}
            {emergencyOn && emergencyQuery.isError ? <InlineMessage tone="danger" text={tr(errorKey(emergencyQuery.error))} /> : null}
            {emergencyOn && isMod && zoom >= EMERGENCY_MIN_ZOOM && !emergencyPoint ? (
              <Button
                label={tr('emergencyLayer.addHere')}
                variant="secondary"
                fullWidth={false}
                onPress={() =>
                  router.push({ pathname: '/emergency-point', params: { lng: String(center.current[0]), lat: String(center.current[1]) } })
                }
              />
            ) : null}
            {filterEmpty ? <InlineMessage tone="secondary" text={tr('filters.noResults')} /> : null}
            {nothingSelected && !picking && !selectedPlace ? <InlineMessage tone="secondary" text={tr('filters.chooseHint')} /> : null}
          </View>

          {chatPick && !picking && !routePicking ? (
            <ChatPickBar target={chatPick} getCenter={() => center.current} bottom={INFO_STRIP_HEIGHT + t.spacing.lg} />
          ) : null}

          {routePicking && !picking ? (
            <>
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
                <Crosshair size={40} color={t.colors.primary} strokeWidth={2.5} />
              </View>
              <View
                style={{
                  position: 'absolute',
                  left: t.spacing.md,
                  right: t.spacing.md,
                  bottom: INFO_STRIP_HEIGHT + t.spacing.lg,
                  padding: t.spacing.md,
                  gap: t.spacing.sm,
                  borderRadius: t.radius.card,
                  backgroundColor: t.colors.surfaceRaised, ...cardShadow(t.scheme) }}
              >
                <Text tone="secondary">{tr('routes.pickHint')}</Text>
                <Button
                  label={tr('routes.pickConfirm')}
                  onPress={() => {
                    const [lng, lat] = center.current;
                    const st = useRouteDraft.getState();
                    st.addStop({ name: tr('routes.stopN', { n: stopCount + 1 }), stopType: 'waypoint', placeId: null, lng, lat, note: '' });
                    st.setPicking(false);
                    router.push('/route-edit');
                  }}
                />
                <Button
                  label={tr('common.cancel')}
                  variant="ghost"
                  onPress={() => {
                    useRouteDraft.getState().setPicking(false);
                    router.push('/route-edit');
                  }}
                />
              </View>
            </>
          ) : null}

          {picking ? (
            <>
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
                <Crosshair size={40} color={t.colors.primary} strokeWidth={2.5} />
              </View>
              <View
                style={{
                  position: 'absolute',
                  left: t.spacing.md,
                  right: t.spacing.md,
                  bottom: INFO_STRIP_HEIGHT + t.spacing.lg,
                  padding: t.spacing.md,
                  gap: t.spacing.sm,
                  borderRadius: t.radius.card,
                  backgroundColor: t.colors.surfaceRaised, ...cardShadow(t.scheme) }}
              >
                <Text tone="secondary">{tr('place.pick.hint')}</Text>
                <Button label={tr('place.pick.confirm')} onPress={() => openNewPlace(center.current)} />
                <Button label={tr('common.cancel')} variant="ghost" onPress={() => setPicking(false)} />
              </View>
            </>
          ) : null}

          {message ? (
            <View style={{ position: 'absolute', top: 64, left: t.spacing.md, right: 80, gap: t.spacing.xs }}>
              <InlineMessage tone="danger" text={tr(message)} />
              {status === 'blocked' ? (
                <Button label={tr('map.location.openSettings')} variant="secondary" fullWidth={false} onPress={() => void Linking.openSettings()} />
              ) : null}
            </View>
          ) : null}
        </>
      ) : null}

      {mapState === 'ready' ? <MapInfoStrip active={isFocused} /> : null}

      {emergencyPoint && !selectedPlace && !friend && !picking ? <EmergencyPointCard point={emergencyPoint} onClose={() => setEmergencyId(null)} /> : null}
      {friend && !selectedPlace && !emergencyPoint && !picking ? (
        <View
          style={{
            position: 'absolute',
            left: t.spacing.md,
            right: t.spacing.md,
            bottom: INFO_STRIP_HEIGHT + t.spacing.lg,
            padding: t.spacing.md,
            gap: t.spacing.sm,
            borderRadius: t.radius.card,
            backgroundColor: t.colors.surfaceRaised,
            borderWidth: 1,
            borderColor: t.colors.border,
            ...floatCardShadow,
          }}
        >
          <Text variant="bodyStrong" numberOfLines={1}>
            {tr('map.friendSharing', { name: friend.label })}
          </Text>
          <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
            <Button
              label={tr('map.friendProfile')}
              fullWidth={false}
              onPress={() => {
                const username = friend.username;
                setFriend(null);
                router.push({ pathname: '/u/[username]', params: { username } });
              }}
            />
            <Button label={tr('common.close')} variant="ghost" fullWidth={false} onPress={() => setFriend(null)} />
          </View>
        </View>
      ) : null}
      {searchPin && !selectedPlace && !picking ? (
        <SearchPinCard pin={searchPin} canAdd={!guest} isAdmin={isAdmin} onClose={() => clearSearchPin(null)} />
      ) : null}

      {guest && guestHint ? (
        <View style={{ position: 'absolute', left: t.spacing.md, right: t.spacing.md, bottom: INFO_STRIP_HEIGHT + t.spacing.lg }}>
          <GuestPrompt compact onClose={() => setGuestHint(false)} />
        </View>
      ) : null}
      <PlaceSheet placeId={guest ? null : selectedPlace} userLocation={location} isAdmin={isAdmin} availableHeight={areaHeight} onClose={() => setSelectedPlace(null)} />
      <LocationPermissionSheet visible={status === 'needsExplanation'} onAllow={() => void requestPermission().then(flyToLocation)} onClose={dismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  controls: { position: 'absolute' },
});
