import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { Button, Text } from '../../components/ui';
import { useIsGuest } from '../../features/auth/authStore';
import { useIsModerator } from '../../features/emergencyPoints/api';
import { useSearchPin } from '../../features/geocode/photon';
import { DEFAULT_CAMERA, MAP_STYLE_URL } from '../../features/map/config';
import { LocationPermissionSheet } from '../../features/map/LocationPermissionSheet';
import { MapView, type MapViewHandle } from '../../features/map/MapView';
import { useCurrentLocation, type LocationStatus } from '../../features/map/useCurrentLocation';
import { LocationMessage, MapBanners } from '../../features/mapScreen/MapBanners';
import { MapControls } from '../../features/mapScreen/MapControls';
import { MapPickOverlays } from '../../features/mapScreen/MapPickOverlays';
import { MapSelectionCard } from '../../features/mapScreen/MapSelectionCard';
import { useMapCamera } from '../../features/mapScreen/useMapCamera';
import { useMapData } from '../../features/mapScreen/useMapData';
import { useMapSelection } from '../../features/mapScreen/useMapSelection';
import { useChatLocationPick } from '../../features/messages/pickStore';
import { useIsAdmin, usePlaceDetail } from '../../features/places/api';
import { CategoryRail, SubcategoryChips } from '../../features/places/CategoryRail';
import { usePlaceFilters } from '../../features/places/filterStore';
import { PlaceSheet } from '../../features/places/PlaceSheet';
import { useRouteDraft } from '../../features/routes/draftStore';
import { MapInfoStrip } from '../../features/tools/MapInfoStrip';
import { useTheme } from '../../theme';

const STATUS_MESSAGE: Partial<Record<LocationStatus, string>> = {
  denied: 'map.location.denied',
  blocked: 'map.location.blocked',
  unavailable: 'map.location.unavailable',
};

/**
 * Map tab: composes the map, its data (useMapData), camera (useMapCamera), the one-card-at-a-time selection
 * (useMapSelection) and the overlay parts in features/mapScreen.
 */
export default function MapTab() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const mapRef = useRef<MapViewHandle>(null);
  const [mapState, setMapState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [areaHeight, setAreaHeight] = useState(0);
  const emergencyOn = usePlaceFilters((s) => s.emergency);
  const emergencyKinds = usePlaceFilters((s) => s.emergencyKinds);
  const isFocused = useIsFocused();
  const guest = useIsGuest();
  const isAdmin = useIsAdmin();
  const isMod = useIsModerator();
  const searchPin = useSearchPin((s) => s.pin);
  // Picking a stop for the route being edited (route editor) or a location for a chat.
  const routePicking = useRouteDraft((s) => s.picking);
  const chatPick = useChatLocationPick((s) => s.target);

  const sel = useMapSelection();
  const { dispatch, picking, placeId: selectedPlace } = sel;
  const { status, location, locate, autoLocate, requestPermission, dismiss } = useCurrentLocation(isFocused);
  const { bbox, zoom, bearing, center, onCameraChange, flyToLocation, onMapReady } = useMapCamera({
    mapRef,
    active: isFocused && mapState === 'ready',
    autoLocate,
    onFocus: (f) => dispatch({ type: 'focus', placeId: f.placeId ?? null }),
  });
  // A place opened from search, a message, a notification … shows even if its category was filtered out.
  const selectedDetail = usePlaceDetail(selectedPlace);
  const reveal = usePlaceFilters((s) => s.reveal);
  useEffect(() => {
    const d = selectedDetail.data;
    if (d && d.id === selectedPlace) reveal(d.category, d.subcategory);
  }, [selectedDetail.data, selectedPlace, reveal]);
  const data = useMapData({ bbox, zoom, ready: mapState === 'ready', guest, selectedPlace, location, emergencyOn, emergencyKinds });
  const emergencyPoint = data.emergencyPoints.find((e) => e.id === sel.emergencyId) ?? null;
  const pickingAny = picking || routePicking || chatPick !== null;

  const message = STATUS_MESSAGE[status];
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(dismiss, 6000);
    return () => clearTimeout(timer);
  }, [message, dismiss]);

  // Everyone signed in can add: admins publish directly, others send a suggestion for review.
  const openNewPlace = useCallback(
    ([lng, lat]: [number, number]) => {
      dispatch({ type: 'stopPicking' });
      const params = { lng: String(lng), lat: String(lat) };
      if (!isMod) {
        router.push({ pathname: '/place-new', params });
        return;
      }
      // Moderators and admins: the same picked spot can become a place or a 112 emergency point.
      Alert.alert(tr('emergencyLayer.addChoiceTitle'), undefined, [
        { text: tr('emergencyLayer.addChoicePlace'), onPress: () => router.push({ pathname: '/place-new', params }) },
        { text: tr('emergencyLayer.addChoiceEmergency'), onPress: () => router.push({ pathname: '/emergency-point', params }) },
        { text: tr('common.cancel'), style: 'cancel' },
      ]);
    },
    [dispatch, isMod, tr],
  );

  const retry = () => {
    setMapState('loading');
    mapRef.current?.reload();
  };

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
        places={data.visiblePlaces}
        density={data.densityPoints}
        friends={data.friends}
        emergency={data.emergencyPoints}
        longPressEnabled={!guest}
        onReady={() => {
          setMapState('ready');
          onMapReady();
        }}
        onError={(e) => {
          if (e.code === 'runtime') return;
          setMapState('error');
        }}
        onCameraChange={onCameraChange}
        onPlacePress={(id) => dispatch({ type: 'placePress', id, guest })}
        onEmergencyPress={(id) => dispatch({ type: 'emergencyPress', id })}
        onFriendPress={(username) => dispatch({ type: 'friendPress', friend: data.friends.find((f) => f.username === username) ?? null })}
        // Adding a place needs an account.
        onLongPress={guest ? undefined : openNewPlace}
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
          <MapControls
            hidden={pickingAny}
            guest={guest}
            onSearch={() => {
              const from = location ? 'me' : 'map';
              const [lng, lat] = location ? [location.lng, location.lat] : center.current;
              router.push({ pathname: '/search', params: { lng: String(lng), lat: String(lat), from } });
            }}
            onZoom={(d) => mapRef.current?.zoomBy(d)}
            onStartPicking={() => dispatch({ type: 'startPicking' })}
            locating={status === 'locating'}
            onLocate={() => void locate().then(flyToLocation)}
            bearing={bearing}
            onResetNorth={() => mapRef.current?.resetNorth()}
          />
          <MapBanners
            pickingAny={pickingAny}
            placesError={data.placesError}
            alertLevel={data.alertLevel}
            alertTitles={data.alertList.map((a) => a.title)}
            onOpenAlerts={() =>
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
            emergencyTooFar={data.emergencyTooFar}
            emergencyError={data.emergencyError}
            filterEmpty={data.filterEmpty}
            showChooseHint={data.categories.length === 0 && !picking && !selectedPlace}
          />
          <MapPickOverlays
            picking={picking}
            routePicking={routePicking}
            chatPick={chatPick}
            getCenter={() => center.current}
            onConfirmPlace={() => openNewPlace(center.current)}
            onCancelPlace={() => dispatch({ type: 'stopPicking' })}
          />
          <LocationMessage messageKey={message} blocked={status === 'blocked'} />
        </>
      ) : null}

      {mapState === 'ready' ? <MapInfoStrip active={isFocused} /> : null}

      <MapSelectionCard
        hidden={picking}
        placeOpen={selectedPlace !== null}
        emergencyPoint={emergencyPoint}
        friend={sel.friend}
        guest={guest}
        guestHint={sel.guestHint}
        isAdmin={isAdmin}
        onClose={() => dispatch({ type: 'close' })}
        onCloseGuestHint={() => dispatch({ type: 'closeGuestHint' })}
      />
      <PlaceSheet placeId={guest ? null : selectedPlace} userLocation={location} isAdmin={isAdmin} availableHeight={areaHeight} onClose={() => dispatch({ type: 'close' })} />
      <LocationPermissionSheet visible={status === 'needsExplanation'} onAllow={() => void requestPermission().then(flyToLocation)} onClose={dismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
});
