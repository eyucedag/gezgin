import { INTERACTION_LIMITS, PLACE_REPORT_REASONS, type PlaceReportReason } from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, Chip, InlineMessage, Screen, Text, TextField, useUnsavedChanges } from '../components/ui';
import { useReportPlace } from '../features/places/interactions';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

export default function PlaceReport() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const report = useReportPlace();
  const [reason, setReason] = useState<PlaceReportReason | null>(null);
  const [details, setDetails] = useState('');
  // Free text is required where the reason alone does not say what is wrong.
  const needsDetails = reason === 'wrong_info' || reason === 'other';
  const canSend = reason !== null && (!needsDetails || details.trim().length >= 10);

  const send = () => {
    if (!canSend || !reason) return;
    report.mutate(
      { placeId: id, reason, details },
      {
        onSuccess: () => {
          Alert.alert(tr('placeReport.sent'));
          leave(() => router.back());
        },
      },
    );
  };

  const leave = useUnsavedChanges({ dirty: reason !== null || details.trim().length > 0, onSave: send, saveLabelKey: 'placeReport.submit' });

  return (
    <Screen>
      {name ? <Text variant="heading">{name}</Text> : null}
      <Text tone="secondary">{tr('placeReport.intro')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {PLACE_REPORT_REASONS.map((r) => (
          <Chip key={r} label={tr(`placeReport.reasons.${r}`)} selected={reason === r} onToggle={() => setReason(r)} />
        ))}
      </View>
      <TextField
        label={needsDetails ? tr('placeReport.details') : `${tr('placeReport.details')} (${tr('common.optional')})`}
        hint={tr('placeReport.detailsHint')}
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={INTERACTION_LIMITS.reportDetailsMax}
      />
      {report.error ? <InlineMessage tone="danger" text={tr(errorKey(report.error))} /> : null}
      <Button label={tr('placeReport.submit')} disabled={!canSend} loading={report.isPending} onPress={send} />
    </Screen>
  );
}
