import { ROUTE_MODE_CHOICES, ROUTE_STOP_TYPES, formatBirthDate, parseDateInput } from '@gezgin/shared';
import { router } from 'expo-router';
import { ArrowDown, ArrowUp, CalendarDays, ChevronDown, ChevronRight, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, View } from 'react-native';
import { Button, Chip, CollapsibleSection, DateField, InlineMessage, Screen, Text, TextField, useSavedNotice, useUnsavedChanges, cardShadow, splitDate } from '../components/ui';
import { fetchRoute, useSaveRoute, type DraftStop } from '../features/routes/api';
import { canMove, draftFromRoute, draftSignature, stopRole, useRouteDraft, withEndpointDefaults, type PickTarget } from '../features/routes/draftStore';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';
import { toggleMode } from '../features/routes/modes';

/** Create / edit a route. The draft lives in a store so "pick on map" can add a stop and come back here. */
/** "GG.AA.YYYY" from the date field → ISO date (null when empty or invalid). */
const isoOf = (text: string): string | null => {
  const r = parseDateInput(text);
  return r.ok ? r.iso : null;
};

export default function RouteEdit() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { draft, baseline, start, patch, updateStop, removeStop, moveStop, setPicking, hasEnd } = useRouteDraft();
  const save = useSaveRoute();
  const [startText, setStartText] = useState(formatBirthDate(draft.startsOn));
  const [endText, setEndText] = useState(formatBirthDate(draft.endsOn));
  const [initialDates, setInitialDates] = useState(() => [startText, endText].join('|'));
  const [error, setError] = useState<string | null>(null);

  // After an edit is saved the editor starts again from the saved route, so a second save uses the new stop-list version.
  const reloadSaved = async (id: string) => {
    const r = await fetchRoute(id).catch(() => null);
    if (!r) return;
    start(draftFromRoute(r));
    const a = formatBirthDate(r.starts_on);
    const b = formatBirthDate(r.ends_on);
    setStartText(a);
    setEndText(b);
    setInitialDates([a, b].join('|'));
    markSaved();
  };

  const submit = () => {
    const s = parseDateInput(startText);
    const e = parseDateInput(endText);
    if (draft.title.trim().length < 2) return setError('routes.errors.title');
    if (!s.ok || !e.ok) return setError('validation.date.format');
    if (s.iso && e.iso && e.iso < s.iso) return setError('routes.errors.dates');
    if (draft.stops.some((x) => x.name.trim().length === 0)) return setError('routes.errors.stopName');
    const stops = withEndpointDefaults(draft.stops, s.iso, e.iso, hasEnd);
    if (stops.some((x) => x.startsOn && x.endsOn && x.endsOn < x.startsOn)) return setError('routes.errors.dates');
    setError(null);
    const values = { ...draft, startsOn: s.iso, endsOn: e.iso, stops };
    // A new route opens its own page (in place of the editor); an edited one stays here (reloaded from the server).
    const done = {
      onSuccess: (id: string) => {
        if (!draft.id) return leave(() => router.replace({ pathname: '/route/[id]', params: { id } }));
        leave.afterSave(() => void reloadSaved(id));
      },
    };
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
  const { notice, markSaved } = useSavedNotice(dirty);
  const leave = useUnsavedChanges({ dirty, onSave: submit });

  // Picking on the map keeps the draft in the store, so leaving this screen for it is not "losing changes".
  const pickOnMap = (target: PickTarget) =>
    leave(() => {
      setPicking(true, target);
      router.navigate('/');
    });

  // Search a place or location for the point: the search screen adds it to the draft and comes back here.
  const searchFor = (target: PickTarget) => {
    setPicking(false, target);
    const c = draft.stops[draft.stops.length - 1];
    router.push({ pathname: '/search', params: { ...(c ? { lng: String(c.lng), lat: String(c.lat), from: 'map' } : {}), routePick: 'editor' } });
  };
  const pickButtons = (target: PickTarget, label: string, disabled = false) => (
    <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
      <View style={{ flex: 1 }}>
        <Button label={tr('routes.searchPoint')} variant="secondary" disabled={disabled} onPress={() => searchFor(target)} />
      </View>
      <View style={{ flex: 1 }}>
        <Button label={label} variant="secondary" disabled={disabled} onPress={() => pickOnMap(target)} />
      </View>
    </View>
  );

  // First stop = start, last = end (with at least two), the rest in between.
  const startStop = draft.stops[0];
  const endStop = hasEnd ? draft.stops[draft.stops.length - 1] : undefined;
  const middleStops = draft.stops.slice(1, hasEnd ? -1 : undefined);
  const [openKeys, setOpenKeys] = useState<ReadonlySet<string>>(new Set());
  const toggleOpen = (k: string) =>
    setOpenKeys((cur) => {
      const next = new Set(cur);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  const renderStop = (s: DraftStop, i: number) => {
    const role = stopRole(i, draft.stops.length, hasEnd);
    const n = draft.stops.length;
    const up = canMove(i, -1, n, hasEnd);
    const down = canMove(i, 1, n, hasEnd);
    const routeDate = role === 'start' ? startText : role === 'end' ? endText : '';
    // A point shows as one line (name and what it is); tapping it opens its details.
    const isOpen = openKeys.has(s.key) || s.name.trim().length === 0;
    const caption = [role === 'middle' ? tr(`routes.stopTypes.${s.stopType}`) : null, s.note.trim() || null].filter(Boolean).join(' · ');
    const Chevron = isOpen ? ChevronDown : ChevronRight;
    return (
      <View key={s.key} style={{ gap: t.spacing.xs, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: isOpen }}
            accessibilityLabel={`${s.name || tr('routes.stopName')}, ${tr('routes.stopDetails')}`}
            onPress={() => toggleOpen(s.key)}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs, minHeight: 40 }}
          >
            {role === 'middle' ? (
              <Text variant="label" tone="secondary" style={{ minWidth: 18 }}>
                {i}
              </Text>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {s.name || tr('routes.stopName')}
              </Text>
              {caption ? (
                <Text variant="caption" tone="secondary" numberOfLines={1}>
                  {caption}
                </Text>
              ) : null}
            </View>
            <Chevron size={18} color={t.colors.textSecondary} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.moveUp')} disabled={!up} onPress={() => moveStop(s.key, -1)} hitSlop={6} style={{ padding: t.spacing.xs, opacity: up ? 1 : 0.3 }}>
            <ArrowUp size={20} color={t.colors.textPrimary} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.moveDown')} disabled={!down} onPress={() => moveStop(s.key, 1)} hitSlop={6} style={{ padding: t.spacing.xs, opacity: down ? 1 : 0.3 }}>
            <ArrowDown size={20} color={t.colors.textPrimary} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('routes.removeStop')} onPress={() => removeStop(s.key)} hitSlop={6} style={{ padding: t.spacing.xs }}>
            <Trash2 size={20} color={t.colors.danger} />
          </Pressable>
        </View>
        {isOpen ? (
          <>
        <TextField
          label={tr(role === 'start' ? 'routes.startName' : role === 'end' ? 'routes.endName' : 'routes.stopName')}
          value={s.name}
          onChangeText={(v) => updateStop(s.key, { name: v })}
          maxLength={120}
        />
        {role !== 'middle' ? (
          <Text variant="caption" tone="secondary">
            {routeDate ? tr(role === 'start' ? 'routes.startDateAuto' : 'routes.endDateAuto', { date: routeDate }) : tr('routes.endpointDateHint')}
          </Text>
        ) : null}
        {role === 'middle' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {ROUTE_STOP_TYPES.map((k) => (
            <Chip key={k} label={tr(`routes.stopTypes.${k}`)} selected={s.stopType === k} onToggle={() => updateStop(s.key, { stopType: k })} />
          ))}
        </View>
        ) : null}
        <TextField
          label={`${tr(role === 'start' ? 'routes.startNote' : role === 'end' ? 'routes.endNote' : 'routes.stopNote')} (${tr('common.optional')})`}
          placeholder={tr(role === 'middle' ? 'routes.stopNotePlaceholder' : 'routes.endpointNotePlaceholder')}
          value={s.note}
          onChangeText={(v) => updateStop(s.key, { note: v })}
          multiline
          maxLength={500}
        />
        {role === 'middle' ? (
        <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
          <View style={{ flex: 1 }}>
            <DateField
              label={`${tr('routes.stopStartsOn')} (${tr('common.optional')})`}
              value={formatBirthDate(s.startsOn ?? null)}
              onChange={(v) => {
                const iso = isoOf(v);
                // An end before the new start is cleared.
                updateStop(s.key, iso && s.endsOn && s.endsOn < iso ? { startsOn: iso, endsOn: null } : { startsOn: iso });
              }}
              minYear={new Date().getFullYear() - 1}
              maxYear={new Date().getFullYear() + 5}
              defaultYear={splitDate(startText)?.y}
              {...(splitDate(startText) ? { minDate: startText } : {})}
            />
          </View>
          <View style={{ flex: 1 }}>
            <DateField
              label={`${tr('routes.stopEndsOn')} (${tr('common.optional')})`}
              value={formatBirthDate(s.endsOn ?? null)}
              onChange={(v) => updateStop(s.key, { endsOn: isoOf(v) })}
              minYear={new Date().getFullYear() - 1}
              maxYear={new Date().getFullYear() + 5}
              {...(s.startsOn ? { minDate: formatBirthDate(s.startsOn) } : {})}
            />
          </View>
        </View>
        ) : null}
          </>
        ) : null}
      </View>
    );
  };

  return (
    <Screen>
      <TextField label={tr('routes.title')} value={draft.title} onChangeText={(v) => patch({ title: v })} maxLength={120} />
      <View style={{ gap: t.spacing.sm }}>
        <Text variant="heading">{tr('routes.start')}</Text>
        {startStop ? renderStop(startStop, 0) : pickButtons('start', tr('routes.pickStart'))}
        {startStop ? <Text variant="heading">{tr('routes.middleStops')}</Text> : null}
        {middleStops.map((x, k) => renderStop(x, k + 1))}
        {startStop ? pickButtons('stop', tr('routes.addStopBetween')) : null}
        <Text variant="heading">{tr('routes.end')}</Text>
        {endStop ? (
          renderStop(endStop, draft.stops.length - 1)
        ) : (
          pickButtons('end', tr('routes.pickEnd'), !startStop)
        )}
      </View>

      <View style={{ gap: t.spacing.xs }}>
        <Text variant="label" tone="secondary">
          {tr('routes.mode')}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {ROUTE_MODE_CHOICES.map((m) => (
            <Chip key={m} label={tr(`routes.modes.${m}`)} selected={draft.modes.includes(m)} onToggle={() => patch({ modes: toggleMode(draft.modes, m) })} />
          ))}
        </View>
      </View>
      {/* Optional: dates (reminders, start/end dates) and notes. Open when something is already filled in. */}
      <CollapsibleSection icon={CalendarDays} title={tr('routes.details')} tint={2} defaultOpen={!!(startText || endText || draft.notes)} summary={[startText, endText].filter(Boolean).join(' – ') || null}>
        <View style={{ flexDirection: 'row', gap: t.spacing.sm }}>
          <View style={{ flex: 1 }}>
            <DateField
              label={`${tr('routes.startsOn')} (${tr('common.optional')})`}
              value={startText}
              onChange={(v) => {
                setStartText(v);
                // An end before the new start is no longer valid: clear it.
                const s = splitDate(v);
                const e = splitDate(endText);
                if (s && e && new Date(e.y, e.m - 1, e.d) < new Date(s.y, s.m - 1, s.d)) setEndText('');
              }}
              minYear={new Date().getFullYear() - 1}
              maxYear={new Date().getFullYear() + 5}
            />
          </View>
          <View style={{ flex: 1 }}>
            <DateField
              label={`${tr('routes.endsOn')} (${tr('common.optional')})`}
              value={endText}
              onChange={setEndText}
              minYear={new Date().getFullYear() - 1}
              maxYear={new Date().getFullYear() + 5}
              defaultYear={splitDate(startText)?.y}
              minDate={splitDate(startText) ? startText : undefined}
            />
          </View>
        </View>

        <TextField label={`${tr('routes.notes')} (${tr('common.optional')})`} value={draft.notes} onChangeText={(v) => patch({ notes: v })} multiline maxLength={2000} />
      </CollapsibleSection>
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
      {save.error ? <InlineMessage tone="danger" text={tr(errorKey(save.error))} /> : null}
      {notice}
      <Button label={tr('common.save')} loading={save.isPending} onPress={submit} />
    </Screen>
  );
}
