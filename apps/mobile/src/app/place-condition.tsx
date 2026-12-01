import { INTERACTION_LIMITS, PLACE_CONDITIONS, type PlaceCondition } from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Chip, InlineMessage, Screen, Text, TextField } from '../components/ui';
import { useReportCondition } from '../features/places/interactions';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

export default function PlaceConditionReport() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const report = useReportCondition();
  const [condition, setCondition] = useState<PlaceCondition | null>(null);
  const [note, setNote] = useState('');

  const send = () => {
    if (!condition) return;
    report.mutate({ placeId: id, condition, note }, { onSuccess: () => router.back() });
  };

  return (
    <Screen>
      {name ? <Text variant="heading">{name}</Text> : null}
      <Text tone="secondary">{tr('conditions.intro')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {PLACE_CONDITIONS.map((c) => (
          <Chip key={c} label={tr(`conditions.kinds.${c}`)} selected={condition === c} onToggle={() => setCondition(c)} />
        ))}
      </View>
      <TextField
        label={`${tr('conditions.note')} (${tr('common.optional')})`}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={INTERACTION_LIMITS.conditionNoteMax}
      />
      <Text variant="caption" tone="secondary">
        {tr('conditions.expiryNote')}
      </Text>
      {report.error ? <InlineMessage tone="danger" text={tr(errorKey(report.error))} /> : null}
      <Button label={tr('conditions.submit')} disabled={!condition} loading={report.isPending} onPress={send} />
    </Screen>
  );
}
