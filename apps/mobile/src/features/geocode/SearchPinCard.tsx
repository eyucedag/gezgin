import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, Pressable, View } from 'react-native';
import { Button, Text, sheetShadow } from '../../components/ui';
import { useTheme } from '../../theme';
import { directionsUrl } from '../places/directions';
import { RoadDistance } from '../places/RoadDistance';
import { INFO_STRIP_HEIGHT } from '../tools/MapInfoStrip';
import type { SearchPin } from './photon';

/** Card for a searched location that is not a Gezgin place: directions and "add to map" (suggestion → review). */
export function SearchPinCard({
  pin,
  canAdd,
  isAdmin,
  from,
  onClose,
}: {
  pin: SearchPin;
  canAdd: boolean;
  isAdmin: boolean;
  from: { lat: number; lng: number } | null;
  onClose: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const add = () => {
    onClose();
    router.push({ pathname: '/place-new', params: { lng: String(pin.lng), lat: String(pin.lat), name: pin.name } });
  };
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
        ...sheetShadow,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: t.spacing.sm }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="heading" accessibilityRole="header">
            {pin.name}
          </Text>
          {pin.area ? <Text tone="secondary">{pin.area}</Text> : null}
          <RoadDistance from={from} to={{ lat: pin.lat, lng: pin.lng }} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={tr('common.close')} onPress={onClose} hitSlop={8} style={{ padding: t.spacing.xxs }}>
          <X size={22} color={t.colors.textSecondary} />
        </Pressable>
      </View>
      {canAdd ? (
        <Text variant="caption" tone="secondary">
          {tr(isAdmin ? 'searchPin.noteAdmin' : 'searchPin.note')}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Button
            label={tr('place.actions.directions')}
            variant="secondary"
            onPress={() => void Linking.openURL(directionsUrl(Platform.OS, { lat: pin.lat, lng: pin.lng }))}
          />
        </View>
        {canAdd ? (
          <View style={{ flex: 1 }}>
            <Button label={tr('searchPin.addToMap')} onPress={add} />
          </View>
        ) : null}
      </View>
    </View>
  );
}
