import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { InlineMessage, Text, cardShadow } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { BadgeGrid } from '../badges/BadgeGrid';
import { useTravelStats } from '../social/api';
import { TURKEY_MAP_SIZE, TURKEY_MAP_VIEWBOX, TURKEY_PROVINCES } from './turkeyProvinces.generated';

function Stat({ value, label }: { value: number; label: string }) {
  const t = useTheme();
  return (
    <View
      style={[{ flex: 1, alignItems: 'center', padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface }, cardShadow(t.scheme)]}
    >
      <Text variant="title">{String(value)}</Text>
      <Text variant="caption" tone="secondary">
        {label}
      </Text>
    </View>
  );
}

function Names({ title, items }: { title: string; items: { code: string; name: string }[] }) {
  const t = useTheme();
  if (items.length === 0) return null;
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="label" tone="secondary">
        {title}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {items.map((a) => (
          <View key={a.code} style={{ borderRadius: t.radius.chip, borderWidth: 1, borderColor: t.colors.border, paddingHorizontal: t.spacing.sm, paddingVertical: t.spacing.xxs }}>
            <Text variant="caption">{a.name}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Travel statistics tab: counts, Türkiye province map (visited ones filled), country and province lists. */
export function TravelStatsView({ userId, isMe, hiddenForOthers }: { userId: string; isMe: boolean; hiddenForOthers: boolean }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const stats = useTravelStats(userId);
  if (stats.isPending) return <ActivityIndicator color={t.colors.primary} />;
  if (stats.isError) return <InlineMessage tone="danger" text={tr(errorKey(stats.error))} />;
  if (!stats.data) return null;
  const s = stats.data;
  const visited = new Set(s.provinces.map((p) => p.code));
  return (
    <View style={{ gap: t.spacing.md }}>
      {isMe && hiddenForOthers ? <InlineMessage tone="secondary" text={tr('profile.stats.hiddenForOthers')} /> : null}
      <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
        <Stat value={s.countries.length} label={tr('profile.stats.countries')} />
        <Stat value={s.provinces.length} label={tr('profile.stats.provinces')} />
        <Stat value={s.place_count} label={tr('profile.stats.places')} />
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={tr('profile.stats.mapLabel', { count: visited.size })}>
        <Svg width="100%" style={{ aspectRatio: TURKEY_MAP_SIZE.width / TURKEY_MAP_SIZE.height }} viewBox={TURKEY_MAP_VIEWBOX}>
          {TURKEY_PROVINCES.map((p) => (
            <Path
              key={p.code}
              d={p.d}
              fill={visited.has(p.code) ? t.colors.primary : t.colors.surfaceMuted}
              stroke={t.colors.background}
              strokeWidth={1.5}
            />
          ))}
        </Svg>
      </View>
      <BadgeGrid userId={userId} />
      {s.place_count === 0 ? <Text tone="secondary">{tr('profile.stats.empty')}</Text> : null}
      <Names title={tr('profile.stats.countryList')} items={s.countries} />
      <Names title={tr('profile.stats.provinceList', { count: s.provinces.length })} items={s.provinces} />
      <Text variant="caption" tone="secondary">
        {tr('profile.stats.source')}
      </Text>
    </View>
  );
}
