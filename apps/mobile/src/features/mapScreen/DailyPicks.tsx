import { Lightbulb } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { useMapFocus, PLACE_FOCUS_ZOOM } from '../map/focusStore';
import { categoryColor } from '../map/markers';
import { CatalogIcon } from '../places/CatalogIcon';
import { INFO_STRIP_HEIGHT } from '../tools/MapInfoStrip';
import { useDailyPickName } from './useDailyPicks';
import type { StoredPick } from './dailyPicksStore';

function PickChip({ pick }: { pick: StoredPick }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const name = useDailyPickName(pick.id);
  const kind = tr(`subcategories.${pick.subcategory}`);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('map.daily.open', { name: name ?? kind })}
      onPress={() => useMapFocus.getState().focus({ center: [pick.lng, pick.lat], zoom: PLACE_FOCUS_ZOOM, placeId: pick.id })}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.spacing.xs,
        maxWidth: 220,
        minHeight: 44,
        paddingHorizontal: t.spacing.md,
        borderRadius: t.radius.chip,
        backgroundColor: t.colors.surfaceRaised,
        borderWidth: 1.5,
        // Same colour as the light bulb on the map, so the chips and the marked places belong together.
        borderColor: t.colors.warning,
      }}
    >
      <CatalogIcon subcategory={pick.subcategory} size={16} color={categoryColor(pick.category)} />
      <Text variant="caption" numberOfLines={1} style={{ flexShrink: 1 }}>
        {name ?? kind}
      </Text>
    </Pressable>
  );
}

/**
 * "Today near you": a few places around the user, the same all day and different the next day.
 * Shown above the bottom info strip while nothing else is open on the map.
 */
export function DailyPicks({ picks, hidden }: { picks: StoredPick[]; hidden: boolean }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  if (hidden || picks.length === 0) return null;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: INFO_STRIP_HEIGHT + t.spacing.sm, gap: t.spacing.xs }}>
      <View
        style={{
          alignSelf: 'flex-start',
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.spacing.xxs,
          marginLeft: t.spacing.md,
          paddingHorizontal: t.spacing.sm,
          paddingVertical: 2,
          borderRadius: t.radius.chip,
          backgroundColor: t.colors.surfaceRaised,
        }}
      >
        <Lightbulb size={14} color={t.colors.warning} />
        <Text variant="caption" tone="secondary">
          {tr('map.daily.title')}
        </Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: t.spacing.md, gap: t.spacing.sm }}>
        {picks.map((p) => (
          <PickChip key={p.id} pick={p} />
        ))}
      </ScrollView>
    </View>
  );
}
