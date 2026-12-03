import { ROUTE_MODES, ROUTE_STOP_TYPES, formatBirthDate, parseDateInput } from '@gezgin/shared';
import { router } from 'expo-router';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, View } from 'react-native';
import { Button, Chip, InlineMessage, Screen, Text, TextField, useUnsavedChanges, cardShadow } from '../components/ui';
import { formatDistance } from '../features/places/geo';
import { useSaveRoute } from '../features/routes/api';
import { draftSignature, useRouteDraft } from '../features/routes/draftStore';
import { legDistances, totalDistance } from '../features/routes/routeGeo';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** Create / edit a route. The draft lives in a store so "pick on map" can add a stop and come back here. */
export default function RouteEdit() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const { draft, baseline, patch, updateStop, removeStop, moveStop, setPicking } = useRouteDraft();
  const save = useSaveRoute();
  const [startText, setStartText] = useState(formatBirthDate(draft.startsOn));
  const [endText, setEndText] = useState(formatBirthDate(draft.endsOn));
  const [initialDates] = useState(() => [startText, endText].join('|'));
  const [error, setError] = useState<string | null>(null);
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;
  const legs = legDistances(draft.stops);

  const submit = () => {
    const s = parseDateInput(startText);
    const e = parseDateInput(endText);
    if (draft.title.trim().length < 2) return setError('routes.errors.title');
    if (!s.ok || !e.ok) return setError('validation.date.format');
    if (s.iso && e.iso && e.iso < s.iso) return setError('routes.errors.dates');
    if (draft.stops.some((x) => x.name.trim().length === 0)) return setError('routes.errors.stopName');
    setError(null);
    const values = { ...draft, startsOn: s.iso, endsOn: e.iso };
    const done = { onSuccess: () => leave(() => router.back()) };
    save.mutate(values, {
      ...done,
      onError: (err) => {
        // Someone else saved the stops meanwhile: ask before overwriting their change.
        if ((err as { code?: string }).code !== 'P0412') return;
        save.reset();
        Alert.alert(tr('routes.conflict.title'), tr('routes.conflict.body'), [
          { text: tr('common.cancel'), style: 'cancel' },
          { text: tr('routes.conflict.overwrite'), style: 'destructive', onPress: () => save.mutate({ ...values, force: true }, done) },
        ]);
      },
    });
  };
  const dirty = draftSignature(draft) !== baseline || [startText, endText].join('|') !== initialDates;
  const leave = useUnsavedChanges({ dirty, onSave: submit });

  // Picking on the map keeps the draft in the store, so leaving this screen for it is not "losing changes".
  const pickOnMap = () =>
    leave(() => {
      setPicking(true);
      router.navigate('/');
    });

  return (
    <Screen>
      <TextField label={tr('routes.title')} value={draft.title} onChangeText={(v) => patch({ title: v })} maxLength={120} />
      <View style={{ gap: t.spacing.xs }}>
        <Text variant="label" tone="secondary">
          {tr('routes.mode')}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {ROUTE_MODES.map((m) => (
            <Chip key={m} label={tr(`routes.modes.${m}`)} selected={draft.mode === m} onToggle={() => patch({ mode: m })} />
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <TextField label={`${tr('routes.startsOn')} (${tr('common.optional')})`} placeholder="GG.AA.YYYY" value={startText} onChangeText={setStartText} keyboardType="numbers-and-punctuation" maxLength={10} />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label={`${tr('routes.endsOn')} (${tr('common.optional')})`} placeholder="GG.AA.YYYY" value={endText} onChangeText={setEndText} keyboardType="numbers-and-punctuation" maxLength={10} />
        </View>
      </View>

      <View style={{ gap: t.spacing.sm }}>
        <Text variant="heading">{tr('routes.stops')}</Text>
        {draft.stops.length === 0 ? <Text tone="secondary">{tr('routes.noStops')}</Text> : null}
        {draft.stops.map((s, i) => (
          <View key={s.key} style={{ gap: t.spacing.xs, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
              <Text variant="label" tone="secondary" style={{ flex: 1 }}>
                {i === 0 ? tr('routes.start') : i === draft.stops.length - 1 ? tr('routes.end') : tr('routes.stopN', { n: i + 1 })}
                {i > 0 ? ` · ${formatDistance(legs[i - 1] ?? 0, locale)}` : ''}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.moveUp')} disabled={i === 0} onPress={() => moveStop(s.key, -1)} hitSlop={6} style={{ padding: 6, opacity: i === 0 ? 0.3 : 1 }}>
                <ArrowUp size={20} color={t.colors.textPrimary} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.moveDown')} disabled={i === draft.stops.length - 1} onPress={() => moveStop(s.key, 1)} hitSlop={6} style={{ padding: 6, opacity: i === draft.stops.length - 1 ? 0.3 : 1 }}>
                <ArrowDown size={20} color={t.colors.textPrimary} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.removeStop')} onPress={() => removeStop(s.key)} hitSlop={6} style={{ padding: 6 }}>
                <Trash2 size={20} color={t.colors.danger} />
              </Pressable>
            </View>
            <TextField label={tr('routes.stopName')} value={s.name} onChangeText={(v) => updateStop(s.key, { name: v })} maxLength={120} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
              {ROUTE_STOP_TYPES.map((k) => (
                <Chip key={k} label={tr(`routes.stopTypes.${k}`)} selected={s.stopType === k} onToggle={() => updateStop(s.key, { stopType: k })} />
              ))}
            </View>
            <TextField
              label={`${tr('routes.stopNote')} (${tr('common.optional')})`}
              placeholder={tr('routes.stopNotePlaceholder')}
              value={s.note}
              onChangeText={(v) => updateStop(s.key, { note: v })}
              multiline
              maxLength={500}
            />
            {s.placeId ? (
              <Text variant="caption" tone="secondary">
                {tr('routes.linkedPlace')}
              </Text>
            ) : null}
          </View>
        ))}
        <Button label={tr('routes.addFromMap')} variant="secondary" onPress={pickOnMap} />
        <Text variant="caption" tone="secondary">
          {tr('routes.addFromPlaceHint')}
        </Text>
        {draft.stops.length > 1 ? (
          <Text tone="secondary">{tr('routes.total', { distance: formatDistance(totalDistance(draft.stops), locale) })}</Text>
        ) : null}
      </View>

      <TextField label={`${tr('routes.notes')} (${tr('common.optional')})`} value={draft.notes} onChangeText={(v) => patch({ notes: v })} multiline maxLength={2000} />
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
      {save.error ? <InlineMessage tone="danger" text={tr(errorKey(save.error))} /> : null}
      <Button label={tr('common.save')} loading={save.isPending} onPress={submit} />
    </Screen>
  );
}
