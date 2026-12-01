import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { Button, InlineMessage, Text } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useAuthStore } from '../auth/authStore';
import { useMyPlaceState, usePlaceConditions, usePlaceRating, usePlaceReviews } from './interactions';
import { Stars } from './Stars';

const useDateFormat = () => {
  const { i18n } = useTranslation();
  return new Intl.DateTimeFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { dateStyle: 'medium' });
};

/** "★★★★☆ 4,2 · 12 değerlendirme" — rendered next to the verification badge. */
export function RatingSummary({ placeId }: { placeId: string }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const rating = usePlaceRating(placeId);
  if (!rating.data) return null;
  const { avg, count } = rating.data;
  if (count === 0 || avg === null) return <Text tone="secondary">{tr('reviews.none')}</Text>;
  const avgText = new Intl.NumberFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(avg);
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs }}
      accessible
      accessibilityLabel={tr('reviews.summaryA11y', { avg: avgText, count })}
    >
      <Stars value={avg} />
      <Text tone="secondary">{tr('reviews.summary', { avg: avgText, count })}</Text>
    </View>
  );
}

const sectionParams = (placeId: string, name: string) => ({ id: placeId, name });

/** Active condition reports (14 days) + "report condition". */
export function ConditionSection({ placeId, name }: { placeId: string; name: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const conditions = usePlaceConditions(placeId);
  const fmt = useDateFormat();
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="heading">{tr('conditions.title')}</Text>
      {conditions.isPending ? <ActivityIndicator color={t.colors.primary} /> : null}
      {conditions.isError ? <InlineMessage tone="danger" text={tr(errorKey(conditions.error))} /> : null}
      {conditions.data?.length === 0 ? <Text tone="secondary">{tr('conditions.none')}</Text> : null}
      {conditions.data?.map((c) => (
        <View key={c.id} style={{ gap: 2, paddingVertical: t.spacing.xxs }}>
          <Text variant="bodyStrong">
            {tr(`conditions.kinds.${c.condition}`)}{' '}
            <Text variant="caption" tone="secondary">
              · {fmt.format(new Date(c.observed_at))}
            </Text>
          </Text>
          {c.note ? <Text tone="secondary">{c.note}</Text> : null}
        </View>
      ))}
      <Text variant="caption" tone="secondary">
        {tr('conditions.expiryNote')}
      </Text>
      <Button label={tr('conditions.report')} variant="secondary" onPress={() => router.push({ pathname: '/place-condition', params: sectionParams(placeId, name) })} />
    </View>
  );
}

/** Reviews list + write / edit own review. */
export function ReviewSection({ placeId, name }: { placeId: string; name: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const userId = useAuthStore((s) => s.session?.user.id);
  const reviews = usePlaceReviews(placeId);
  const mine = useMyPlaceState(placeId);
  const fmt = useDateFormat();
  const hasMine = !!mine.data?.review;
  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="heading">{tr('reviews.title')}</Text>
      <Button
        label={hasMine ? tr('reviews.editMine') : tr('reviews.write')}
        variant="secondary"
        onPress={() => router.push({ pathname: '/place-review', params: sectionParams(placeId, name) })}
      />
      {reviews.isPending ? <ActivityIndicator color={t.colors.primary} /> : null}
      {reviews.isError ? <InlineMessage tone="danger" text={tr(errorKey(reviews.error))} /> : null}
      {reviews.data?.length === 0 ? <Text tone="secondary">{tr('reviews.empty')}</Text> : null}
      {reviews.data?.map((r) => (
        <View key={r.id} style={{ gap: t.spacing.xxs, paddingVertical: t.spacing.xs, borderTopWidth: 1, borderTopColor: t.colors.border }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }} accessible accessibilityLabel={tr('reviews.stars', { count: r.rating })}>
            <Stars value={r.rating} size={14} />
            <Text variant="label" tone="secondary" style={{ flexShrink: 1 }} numberOfLines={1}>
              {r.userId === userId ? tr('reviews.you') : (r.author ?? tr('admin.unknownUser'))} · {fmt.format(new Date(r.updatedAt))}
            </Text>
          </View>
          {r.body ? <Text>{r.body}</Text> : null}
        </View>
      ))}
    </View>
  );
}
