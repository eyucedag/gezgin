import { X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, Pressable, View } from 'react-native';
import { Button, Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { directionsUrl } from '../places/directions';
import { INFO_STRIP_HEIGHT } from '../tools/MapInfoStrip';

export interface OsmPoi {
  name: string | null;
  cls: string;
  sub: string | null;
  lngLat: [number, number];
}

/** Type label for an OpenStreetMap POI: subclass first, then class, then a generic word. */
export function useOsmKindLabel() {
  const { t: tr } = useTranslation();
  return (poi: Pick<OsmPoi, 'cls' | 'sub'>) =>
    tr(`osm.kinds.${poi.sub ?? '_'}`, { defaultValue: tr(`osm.kinds.${poi.cls}`, { defaultValue: tr('osm.kinds.default') }) });
}

/** Small card for a base-map (OpenStreetMap) place: name, type, source note and directions. */
export function OsmPoiCard({ poi, onClose }: { poi: OsmPoi; onClose: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const kindLabel = useOsmKindLabel();
  const [lng, lat] = poi.lngLat;
  const kind = kindLabel(poi);
  return (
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
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 8,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: t.spacing.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="heading" accessibilityRole="header">
            {poi.name ?? kind}
          </Text>
          {poi.name ? <Text tone="secondary">{kind}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('common.close')} onPress={onClose} hitSlop={8} style={{ padding: t.spacing.xxs }}>
          <X size={22} color={t.colors.textSecondary} />
        </Pressable>
      </View>
      <Text variant="caption" tone="secondary">
        {tr('osm.note')}
      </Text>
      <Button label={tr('place.actions.directions')} variant="secondary" onPress={() => void Linking.openURL(directionsUrl(Platform.OS, { lat, lng }))} />
    </View>
  );
}
