import { AMENITY_KEYS, type AmenityKey } from '@gezgin/shared';
import { CookingPot, Container, ListChecks, Droplet, PlugZap, ShowerHead, ThermometerSun, Toilet, WashingMachine, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SectionCard, Text } from '../../components/ui';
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
/** Facilities as a card of icon tiles, so they never read like the buttons or info rows around them. */
export function AmenityList({ keys }: { keys: readonly AmenityKey[] }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  if (keys.length === 0) return null;
  return (
    <SectionCard icon={ListChecks} title={tr('amenities.title')} tint={1}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: t.spacing.sm }}>
        {keys.map((k) => {
          const Icon = AMENITY_ICON[k];
          return (
            <View key={k} accessible accessibilityLabel={tr(`attributes.${k}.label`)} style={{ width: '25%', alignItems: 'center', gap: t.spacing.xxs, paddingHorizontal: 2 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={20} color={t.colors.primary} />
              </View>
              <Text variant="caption" align="center" numberOfLines={2}>
                {tr(`attributes.${k}.label`)}
              </Text>
            </View>
          );
        })}
      </View>
    </SectionCard>
  );
}
