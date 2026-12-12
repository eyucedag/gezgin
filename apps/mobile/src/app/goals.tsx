import { GOAL_METRICS, GOAL_PERIODS, GOAL_TARGET_MAX, type GoalMetric, type GoalPeriod } from '@gezgin/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, View } from 'react-native';
import { Button, Chip, InlineMessage, READABLE, Text, TextField, cardShadow } from '../components/ui';
import { useDeleteGoal, useGoalProgress, useSaveGoal } from '../features/badges/api';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** Personal goals: private to the owner, no deadlines pressure or streaks. */
export default function Goals() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const goals = useGoalProgress();
  const save = useSaveGoal();
  const del = useDeleteGoal();
  const [metric, setMetric] = useState<GoalMetric>('distance_km');
  const [period, setPeriod] = useState<GoalPeriod>('year');
  const [text, setText] = useState('');
  const target = Number.parseInt(text, 10);
  const valid = Number.isInteger(target) && target >= 1 && target <= GOAL_TARGET_MAX;
  const add = async () => {
    await save.mutateAsync({ metric, period, target });
    setText('');
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.colors.background }} contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.md }, READABLE]}>
      <Text tone="secondary">{tr('goals.intro')}</Text>
      {goals.data?.length === 0 ? <Text tone="secondary">{tr('goals.empty')}</Text> : null}
      {goals.data?.map((g) => {
        const pct = Math.min(1, g.progress / g.target);
        return (
          <View key={g.goal_id} style={[{ gap: t.spacing.xs, padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface }, cardShadow(t.scheme)]}>
            <Text variant="bodyStrong">{tr(`goals.metric.${g.metric}`)} · {tr(`goals.period.${g.period}`)}</Text>
            <Text>{tr('goals.progress', { value: g.progress, target: g.target })}</Text>
            <View accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }} style={{ height: 8, borderRadius: 4, backgroundColor: t.colors.surfaceMuted, overflow: 'hidden' }}>
              <View style={{ width: `${pct * 100}%`, height: 8, backgroundColor: t.colors.primary }} />
            </View>
            {g.progress >= g.target ? <Text tone="secondary">{tr('goals.reached')}</Text> : null}
            <Button
              label={tr('goals.delete')}
              variant="secondary"
              fullWidth={false}
              onPress={() => Alert.alert(tr('goals.deleteTitle'), undefined, [{ text: tr('common.cancel'), style: 'cancel' }, { text: tr('goals.delete'), style: 'destructive', onPress: () => del.mutate(g.goal_id) }])}
            />
          </View>
        );
      })}
      <View style={{ gap: t.spacing.sm }}>
        <Text variant="bodyStrong">{tr('goals.new')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {GOAL_METRICS.map((m) => (
            <Chip key={m} label={tr(`goals.metric.${m}`)} selected={metric === m} onToggle={() => setMetric(m)} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
          {GOAL_PERIODS.map((p) => (
            <Chip key={p} label={tr(`goals.period.${p}`)} selected={period === p} onToggle={() => setPeriod(p)} />
          ))}
        </View>
        <TextField label={tr('goals.target')} value={text} onChangeText={setText} keyboardType="number-pad" maxLength={6} />
        {save.isError ? <InlineMessage tone="danger" text={tr(errorKey(save.error))} /> : null}
        <Button label={tr('goals.save')} disabled={!valid} loading={save.isPending} onPress={add} />
      </View>
    </ScrollView>
  );
}
