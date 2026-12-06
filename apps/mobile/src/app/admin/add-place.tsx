import { PLACE_FOCUS_ZOOM } from '../../features/map/focusStore';
import { googleMapsPlaceName, isShortMapsLink, parsePointInput } from '@gezgin/shared';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, InlineMessage, Screen, Text, TextField } from '../../components/ui';
import { resolveShortMapsLink } from '../../features/geocode/photon';
import { MapView, type MapViewHandle } from '../../features/map/MapView';
import { MAP_STYLE_URL } from '../../features/map/config';
import { useTheme } from '../../theme';

type Point = { lng: number; lat: number };

/** Admin quick add: point from coordinates, a Google Maps link or a long press on the preview map → full place form. */
export default function AdminAddPlace() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const mapRef = useRef<MapViewHandle>(null);
  const [text, setText] = useState('');
  const [point, setPoint] = useState<Point | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const place = (p: Point, n: string | null) => {
    setPoint(p);
    setName(n);
    setError(null);
    mapRef.current?.flyTo([p.lng, p.lat], PLACE_FOCUS_ZOOM);
  };

  const read = async () => {
    const input = text.trim();
    if (!input) return;
    let p = parsePointInput(input);
    let n = googleMapsPlaceName(input);
    if (!p && isShortMapsLink(input)) {
      setBusy(true);
      const full = await resolveShortMapsLink(input);
      setBusy(false);
      p = full ? parsePointInput(full) : null;
      n = full ? googleMapsPlaceName(full) : null;
    }
    if (p) place(p, n);
    else setError(tr('adminAddPlace.badPoint'));
  };

  return (
    <Screen>
      <Text tone="secondary">{tr('adminAddPlace.intro')}</Text>
      <TextField
        label={tr('adminAddPlace.pointLabel')}
        placeholder={tr('adminAddPlace.pointPlaceholder')}
        value={text}
        onChangeText={setText}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={() => void read()}
        error={error ?? undefined}
      />
      <Button label={tr('adminAddPlace.show')} variant="secondary" loading={busy} onPress={() => void read()} />
      <Text variant="caption" tone="secondary">
        {tr('adminAddPlace.mapHint')}
      </Text>
      <View style={{ height: 300, borderRadius: t.radius.card, overflow: 'hidden', borderWidth: 1, borderColor: t.colors.border }}>
        <MapView
          ref={mapRef}
          styleUrl={MAP_STYLE_URL}
          initialCenter={[35.2, 39]}
          initialZoom={5}
          background={t.colors.background}
          userDotColor={t.colors.info}
          clusterColor={t.colors.primary}
          pinColor={t.colors.danger}
          pin={point}
          language={i18n.language}
          userLocation={null}
          places={[]}
          longPressEnabled
          onLongPress={([lng, lat]) => place({ lng, lat }, name)}
        />
      </View>
      {point ? (
        <Text>{tr('place.new.coords', { lat: point.lat.toFixed(5), lng: point.lng.toFixed(5) })}</Text>
      ) : (
        <InlineMessage tone="secondary" text={tr('adminAddPlace.noPoint')} />
      )}
      <Button
        label={tr('adminAddPlace.next')}
        disabled={!point}
        onPress={() =>
          point && router.push({ pathname: '/place-new', params: { lng: String(point.lng), lat: String(point.lat), ...(name ? { name } : {}) } })
        }
      />
    </Screen>
  );
}
