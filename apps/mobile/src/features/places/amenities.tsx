import { AMENITY_KEYS, type AmenityKey } from '@gezgin/shared';
import { ListChecks } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SectionCard, Text } from '../../components/ui';
import { useTheme } from '../../theme';

export const isAmenity = (key: string): key is AmenityKey => (AMENITY_KEYS as readonly string[]).includes(key);

/** Amenities a place has (attributes set to true), in catalog order. */
export function amenitiesOf(attributes: Record<string, string | boolean>): AmenityKey[] {
  return AMENITY_KEYS.filter((k) => attributes[k] === true);
}

/** Icon + label chips for a place card. */
/** Facilities as plain labels in their own card, apart from the buttons and info rows around them. */
export function AmenityList({ keys }: { keys: readonly AmenityKey[] }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  if (keys.length === 0) return null;
  return (
    <SectionCard icon={ListChecks} title={tr('amenities.title')} tint={1}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {keys.map((k) => (
          <View key={k} style={{ paddingHorizontal: t.spacing.sm, paddingVertical: 6, borderRadius: t.radius.chip, borderWidth: 1, borderColor: t.colors.border }}>
            <Text variant="label">{tr(`attributes.${k}.label`)}</Text>
          </View>
        ))}
      </View>
    </SectionCard>
  );
}
