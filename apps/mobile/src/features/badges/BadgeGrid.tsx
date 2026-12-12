import { BADGES } from '@gezgin/shared';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Award } from 'lucide-react-native';
import { Text, cardShadow } from '../../components/ui';
import { useTheme } from '../../theme';
import { useBadgeMetrics } from './api';

/** Badges earned from real activity; locked ones show how far the user is. No streaks or rankings. */
export function BadgeGrid({ userId }: { userId: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const m = useBadgeMetrics(userId);
  if (!m.data) return null;
  const metrics = m.data;
  const earned = BADGES.filter((b) => metrics[b.metric] >= b.threshold);
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="label" tone="secondary">
        {tr('badges.title', { count: earned.length, total: BADGES.length })}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {BADGES.map((b) => {
          const done = metrics[b.metric] >= b.threshold;
          const tint = t.colors.tints[0];
          return (
            <View
              key={b.id}
              accessible
              accessibilityLabel={`${tr(`badges.items.${b.id}`)}, ${tr(done ? 'badges.earned' : 'badges.locked')}`}
              style={[
                { width: '31%', alignItems: 'center', gap: 4, padding: t.spacing.xs, borderRadius: t.radius.card, backgroundColor: t.colors.surface, opacity: done ? 1 : 0.5 },
                cardShadow(t.scheme),
              ]}
            >
              <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? tint?.bg : t.colors.surfaceMuted }}>
                <Award size={18} color={done ? tint?.fg : t.colors.textSecondary} />
              </View>
              <Text variant="caption" style={{ textAlign: 'center' }}>
                {tr(`badges.items.${b.id}`)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
