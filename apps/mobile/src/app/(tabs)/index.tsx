import { LocateFixed, Minus, Plus } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import { Button, IconButton, InlineMessage, Text } from '../../components/ui';
import { MapView, type MapViewHandle } from '../../features/map/MapView';
import { DEFAULT_CAMERA, LOCATE_ZOOM, MAP_STYLE_URLS } from '../../features/map/config';
import { LocationPermissionSheet } from '../../features/map/LocationPermissionSheet';
import { useCurrentLocation, type LocationStatus } from '../../features/map/useCurrentLocation';
import { useTheme } from '../../theme';

const STATUS_MESSAGE: Partial<Record<LocationStatus, string>> = {
  denied: 'map.location.denied',
  blocked: 'map.location.blocked',
  unavailable: 'map.location.unavailable',
};

export default function MapTab() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const mapRef = useRef<MapViewHandle>(null);
  const [mapState, setMapState] = useState<'loading' | 'ready' | 'error'>('loading');
  const { status, location, locate, requestPermission, dismiss } = useCurrentLocation();
  const message = STATUS_MESSAGE[status];

  // Hide location messages after a few seconds.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(dismiss, 6000);
    return () => clearTimeout(timer);
  }, [message, dismiss]);

  const flyToLocation = useCallback((loc: { lng: number; lat: number } | null) => {
    if (loc) mapRef.current?.flyTo([loc.lng, loc.lat], LOCATE_ZOOM);
  }, []);

  const onLocatePress = async () => flyToLocation(await locate());
  const onAllow = async () => flyToLocation(await requestPermission());

  const retry = () => {
    setMapState('loading');
    mapRef.current?.reload();
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <MapView
        ref={mapRef}
        styleUrl={MAP_STYLE_URLS[t.scheme]}
        initialCenter={DEFAULT_CAMERA.center}
        initialZoom={DEFAULT_CAMERA.zoom}
        background={t.colors.background}
        userDotColor={t.colors.info}
        language={i18n.language}
        userLocation={location}
        onReady={() => setMapState('ready')}
        onError={(e) => {
          // Only a missing library/style blocks the map; runtime warnings (e.g. a tile) do not.
          if (e.code !== 'runtime') setMapState('error');
        }}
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
          <View style={[styles.controls, { left: t.spacing.md, bottom: t.spacing.lg, gap: t.spacing.sm }]}>
            <IconButton icon={Plus} label={tr('map.zoomIn')} onPress={() => mapRef.current?.zoomBy(1)} />
            <IconButton icon={Minus} label={tr('map.zoomOut')} onPress={() => mapRef.current?.zoomBy(-1)} />
            <IconButton icon={LocateFixed} label={tr('map.locate')} busy={status === 'locating'} onPress={() => void onLocatePress()} />
          </View>
          {message ? (
            <View style={{ position: 'absolute', top: t.spacing.md, left: t.spacing.md, right: t.spacing.md, gap: t.spacing.xs }}>
              <InlineMessage tone="danger" text={tr(message)} />
              {status === 'blocked' ? (
                <Button label={tr('map.location.openSettings')} variant="secondary" fullWidth={false} onPress={() => void Linking.openSettings()} />
              ) : null}
            </View>
          ) : null}
        </>
      ) : null}

      <LocationPermissionSheet visible={status === 'needsExplanation'} onAllow={() => void onAllow()} onClose={dismiss} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  controls: { position: 'absolute' },
});
