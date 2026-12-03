import { CONTENT_REPORT_REASONS, type ContentReportReason } from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, Chip, InlineMessage, Screen, Text, TextField } from '../components/ui';
import { useReportContent, type ReportKind } from '../features/reports/api';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

const KINDS: ReportKind[] = ['user', 'post', 'comment', 'message'];

/** Report a person, post, comment or message: reason + optional details (required for "Diğer"). */
export default function Report() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const params = useLocalSearchParams<{ kind: string; id: string; name?: string }>();
  const kind = (KINDS as string[]).includes(params.kind) ? (params.kind as ReportKind) : null;
  const report = useReportContent();
  const [reason, setReason] = useState<ContentReportReason | null>(null);
  const [details, setDetails] = useState('');
  const canSend = reason !== null && (reason !== 'other' || details.trim().length >= 10);
  if (!kind || !params.id) return <InlineMessage tone="danger" text={tr('errors.generic')} />;
  const send = () => {
    if (!reason || !canSend) return;
    report.mutate(
      { kind, id: params.id, reason, details },
      {
        onSuccess: () => {
          Alert.alert(tr('report.sent'));
          router.back();
        },
      },
    );
  };
  return (
    <Screen>
      <Text variant="label" tone="secondary">
        {tr(`report.kinds.${kind}`)}
        {params.name ? ` · ${params.name}` : ''}
      </Text>
      <Text tone="secondary">{tr('report.intro')}</Text>
      {kind === 'message' ? <InlineMessage tone="secondary" text={tr('report.messageNote')} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {CONTENT_REPORT_REASONS.map((r) => (
          <Chip key={r} label={tr(`report.reasons.${r}`)} selected={reason === r} onToggle={() => setReason(r)} />
        ))}
      </View>
      <TextField label={tr('report.details')} hint={tr('report.detailsHint')} value={details} onChangeText={setDetails} multiline maxLength={500} />
      {report.error ? <InlineMessage tone="danger" text={tr(errorKey(report.error))} /> : null}
      <Button label={tr('report.send')} disabled={!canSend} loading={report.isPending} onPress={send} />
    </Screen>
  );
}
