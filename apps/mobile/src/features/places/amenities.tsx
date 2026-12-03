import { AMENITY_KEYS, type AmenityKey } from '@gezgin/shared';
import { CookingPot, Container, Droplet, PlugZap, ShowerHead, ThermometerSun, Toilet, WashingMachine, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from '../../components/ui';
import { useTheme } from '../../theme';

export const AMENITY_ICON: Record<AmenityKey, LucideIcon> = {
  amenity_electricity: PlugZap,
  amenity_water: Droplet,
  amenity_toilet: Toilet,
  amenity_shower: ShowerHead,
  amenity_hot_water: ThermometerSun,
  amenity_laundry: WashingMachine,
  amenity_kitchen: CookingPot,
  amenity_dump_station: Container,
};

export const isAmenity = (key: string): key is AmenityKey => (AMENITY_KEYS as readonly string[]).includes(key);

/** Amenities a place has (attributes set to true), in catalog order. */
export function amenitiesOf(attributes: Record<string, string | boolean>): AmenityKey[] {
  return AMENITY_KEYS.filter((k) => attributes[k] === true);
}

/** Icon + label chips for a place card. */
export function AmenityList({ keys }: { keys: readonly AmenityKey[] }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  if (keys.length === 0) return null;
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="heading">{tr('amenities.title')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {keys.map((k) => {
          const Icon = AMENITY_ICON[k];
          return (
            <View
              key={k}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: t.spacing.sm, paddingVertical: 6, borderRadius: t.radius.chip, backgroundColor: t.colors.primarySoft }}
            >
              <Icon size={16} color={t.colors.primary} />
              <Text variant="label" style={{ color: t.colors.primary }}>
                {tr(`attributes.${k}.label`)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
