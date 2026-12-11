import { localeTag } from '../lib/i18n';
import { BadgeCheck, CircleCheck, Circle } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField, cardShadow } from '../components/ui';
import { useMyVerification, useRequestVerification } from '../features/profile/extras';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** "Verified traveler": my progress against the thresholds, then a request a moderator reviews. */
export default function Verification() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const v = useMyVerification();
  const request = useRequestVerification();
  const [note, setNote] = useState('');
  if (v.isPending) return <LoadingState />;
  if (v.isError || !v.data) return <ErrorState messageKey={errorKey(v.error)} onRetry={() => void v.refetch()} />;
  const d = v.data;
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium' });
  const pending = d.request?.status === 'pending';
  const requestError = request.error
    ? (request.error as { code?: string }).code === 'P0409'
      ? 'profileVerify.alreadyPending'
      : errorKey(request.error)
    : null;

  const rows: { done: boolean; label: string }[] = [
    { done: d.account_days >= d.min_account_days, label: tr('profileVerify.ruleDays', { have: d.account_days, need: d.min_account_days }) },
    { done: d.approved_places >= d.min_approved_places, label: tr('profileVerify.rulePlaces', { have: d.approved_places, need: d.min_approved_places }) },
    { done: d.reviews >= d.min_reviews, label: tr('profileVerify.ruleReviews', { have: d.reviews, need: d.min_reviews }) },
  ];

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: t.spacing.xs }}>
        <BadgeCheck size={40} color={d.is_verified ? t.colors.success : t.colors.textSecondary} />
        <Text variant="heading" align="center">
          {d.is_verified ? tr('profileVerify.verified') : tr('profileVerify.notVerified')}
        </Text>
        <Text tone="secondary" align="center">
          {tr('profileVerify.intro')}
        </Text>
      </View>
      {!d.is_verified ? (
        <>
          <View style={{ gap: t.spacing.xs, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}>
            <Text variant="label" tone="secondary">
              {tr('profileVerify.rulesTitle')}
            </Text>
            {rows.map((r) => (
              <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
                {r.done ? <CircleCheck size={18} color={t.colors.success} /> : <Circle size={18} color={t.colors.textSecondary} />}
                <Text style={{ flex: 1 }}>{r.label}</Text>
              </View>
            ))}
            <Text variant="caption" tone="secondary">
              {tr('profileVerify.rulesHint')}
            </Text>
          </View>
          {pending && d.request ? (
            <InlineMessage tone="secondary" text={tr('profileVerify.pending', { date: fmt.format(new Date(d.request.created_at)) })} />
          ) : (
            <>
              {d.request?.status === 'rejected' ? (
                <InlineMessage
                  tone="secondary"
                  text={d.request.reviewer_note ? tr('profileVerify.rejectedNote', { note: d.request.reviewer_note }) : tr('profileVerify.rejected')}
                />
              ) : null}
              {d.eligible ? (
                <>
                  <TextField
                    label={`${tr('profileVerify.note')} (${tr('common.optional')})`}
                    placeholder={tr('profileVerify.notePlaceholder')}
                    value={note}
                    onChangeText={setNote}
                    multiline
                    maxLength={500}
                  />
                  {requestError ? <InlineMessage tone="danger" text={tr(requestError)} /> : null}
                  <Button label={tr('profileVerify.request')} loading={request.isPending} onPress={() => request.mutate(note, { onSuccess: () => setNote('') })} />
                </>
              ) : (
                <InlineMessage tone="secondary" text={tr('profileVerify.notEligible')} />
              )}
            </>
          )}
        </>
      ) : null}
    </Screen>
  );
}
