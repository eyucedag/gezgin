import { localeTag } from '../../lib/i18n';
import { PLACE_PRICE_KINDS, type PlacePriceKind } from '@gezgin/shared';
import { CircleCheck, CircleX } from 'lucide-react-native';
import { useState } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, Chip, InlineMessage, Text, TextField } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useConfirmPlaceStatus, useSetPlaceInfo, type PlaceDetail } from './api';

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

/** Whole days between an ISO time and now (0 = today). */
export function daysAgo(iso: string, now: Date = new Date()): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));
}

/** Season months as ranges ("Haziran–Eylül"), wrapping over the new year. */
export function seasonText(months: readonly number[], name: (m: number) => string): string {
  const set = new Set(months);
  const ranges: [number, number][] = [];
  for (const m of MONTHS) {
    if (!set.has(m) || set.has(m === 1 ? 12 : m - 1)) continue;
    let end: number = m;
    while (set.has(end === 12 ? 1 : end + 1) && (end === 12 ? 1 : end + 1) !== m) end = end === 12 ? 1 : end + 1;
    ranges.push([m, end]);
  }
  return ranges.map(([a, b]) => (a === b ? name(a) : `${name(a)}–${name(b)}`)).join(', ');
}

/** "bugün" for today, otherwise "N gün önce" (two keys: `<base>Today` / `<base>Ago`). */
function agoText(tr: TFunction, base: 'updated' | 'lastOpen', days: number, extra: Record<string, number> = {}) {
  return days === 0 ? tr(`place.info.${base}Today`, extra) : tr(`place.info.${base}Ago`, { count: days, ...extra });
}

function useMonthName() {
  const { i18n } = useTranslation();
  const locale = localeTag(i18n.language);
  const fmt = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
  return (m: number) => fmt.format(new Date(Date.UTC(2026, m - 1, 15)));
}

/** Hours, season and price (entered by admins) plus "Bugün buradaydım: açık / kapanmış". */
export function PlaceInfo({ place, guest, isAdmin }: { place: PlaceDetail; guest: boolean; isAdmin: boolean }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const monthName = useMonthName();
  const [editing, setEditing] = useState(false);
  const hasInfo = Boolean(place.opening_hours || place.season_months?.length || place.price_kind || place.price_note);
  const price = [place.price_kind ? tr(`place.info.price.${place.price_kind}`) : null, place.price_note].filter(Boolean).join(' · ');

  const row = (label: string, value: string) => (
    <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: t.spacing.md }}>
      <Text tone="secondary">{label}</Text>
      <Text style={{ flexShrink: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );

  return (
    <View style={{ gap: t.spacing.xs }}>
      {hasInfo || isAdmin ? <Text variant="heading">{tr('place.info.title')}</Text> : null}
      {editing ? (
        <PlaceInfoForm place={place} onDone={() => setEditing(false)} />
      ) : (
        <>
          {place.opening_hours ? row(tr('place.info.hours'), place.opening_hours) : null}
          {place.season_months?.length ? row(tr('place.info.season'), seasonText(place.season_months, monthName)) : null}
          {price ? row(tr('place.info.priceLabel'), price) : null}
          {hasInfo && place.info_updated_at ? (
            <Text variant="caption" tone="secondary">
              {agoText(tr, 'updated', daysAgo(place.info_updated_at))}
            </Text>
          ) : null}
          {isAdmin ? <Button label={tr(hasInfo ? 'place.info.edit' : 'place.info.add')} variant="secondary" onPress={() => setEditing(true)} /> : null}
        </>
      )}
      <StatusCheck place={place} guest={guest} />
    </View>
  );
}

function StatusCheck({ place, guest }: { place: PlaceDetail; guest: boolean }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const confirm = useConfirmPlaceStatus(place.id);
  const mine = place.my_check_today ?? null;
  const opens = place.open_confirmations ?? 0;
  const closed = place.closed_reports ?? 0;

  const choice = (open: boolean) => {
    const selected = mine === open;
    const Icon = open ? CircleCheck : CircleX;
    const color = open ? t.colors.success : t.colors.danger;
    return (
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ selected, disabled: confirm.isPending }}
        accessibilityLabel={tr(open ? 'place.info.wasOpen' : 'place.info.wasClosed')}
        disabled={confirm.isPending}
        onPress={() => confirm.mutate(open)}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: t.spacing.xxs,
          minHeight: t.minTouchTarget,
          borderRadius: t.radius.chip,
          borderWidth: 1,
          borderColor: selected ? color : t.colors.border,
          backgroundColor: selected ? t.colors.surfaceMuted : 'transparent',
        }}
      >
        <Icon size={18} color={selected ? color : t.colors.textSecondary} />
        <Text variant="label" style={{ color: selected ? color : t.colors.textPrimary }}>
          {tr(open ? 'place.info.wasOpen' : 'place.info.wasClosed')}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="caption" tone="secondary">
        {place.last_open_at
          ? agoText(tr, 'lastOpen', daysAgo(place.last_open_at), { people: opens })
          : tr('place.info.noConfirm')}
      </Text>
      {closed > 0 ? <Text variant="caption" tone="danger">{tr('place.info.closedReports', { count: closed })}</Text> : null}
      {guest ? null : (
        <>
          <Text variant="label">{tr('place.info.wasHere')}</Text>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: t.spacing.xs }}>
            {choice(true)}
            {choice(false)}
          </View>
          {confirm.error ? <InlineMessage tone="danger" text={tr(errorKey(confirm.error))} /> : null}
        </>
      )}
    </View>
  );
}

function PlaceInfoForm({ place, onDone }: { place: PlaceDetail; onDone: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const monthName = useMonthName();
  const save = useSetPlaceInfo(place.id);
  const [hours, setHours] = useState(place.opening_hours ?? '');
  const [months, setMonths] = useState<number[]>(place.season_months ?? []);
  const [priceKind, setPriceKind] = useState<PlacePriceKind | null>(place.price_kind ?? null);
  const [priceNote, setPriceNote] = useState(place.price_note ?? '');

  const toggleMonth = (m: number) => setMonths((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m].sort((a, b) => a - b)));

  return (
    <View style={{ gap: t.spacing.sm }}>
      <TextField label={tr('place.info.hours')} hint={tr('place.info.hoursHint')} value={hours} onChangeText={setHours} maxLength={200} />
      <Text variant="label">{tr('place.info.season')}</Text>
      <Text variant="caption" tone="secondary">{tr('place.info.seasonHint')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {MONTHS.map((m) => (
          <Chip key={m} label={monthName(m)} selected={months.includes(m)} onToggle={() => toggleMonth(m)} />
        ))}
      </View>
      <Text variant="label">{tr('place.info.priceLabel')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
        {PLACE_PRICE_KINDS.map((k) => (
          <Chip key={k} label={tr(`place.info.price.${k}`)} selected={priceKind === k} onToggle={() => setPriceKind(priceKind === k ? null : k)} />
        ))}
      </View>
      <TextField label={tr('place.info.priceNote')} value={priceNote} onChangeText={setPriceNote} maxLength={200} />
      {save.error ? <InlineMessage tone="danger" text={tr(errorKey(save.error))} /> : null}
      <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
        <View style={{ flex: 1 }}>
          <Button label={tr('common.cancel')} variant="ghost" onPress={onDone} />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label={tr('common.save')}
            loading={save.isPending}
            onPress={() => save.mutate({ openingHours: hours, seasonMonths: months, priceKind, priceNote }, { onSuccess: onDone })}
          />
        </View>
      </View>
    </View>
  );
}
