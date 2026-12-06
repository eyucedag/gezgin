import { CalendarDays } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useTheme } from '../../theme';
import { Button } from './Button';
import { sheetShadow } from './cardShadow';
import { Text } from './Text';

const ROW = 44;
const VISIBLE_ROWS = 5;
const pad = (n: number) => String(n).padStart(2, '0');
const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** "GG.AA.YYYY" → parts (null when empty or not a date). */
export function splitDate(value: string): { d: number; m: number; y: number } | null {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(value.trim());
  if (!m) return null;
  const d = Number(m[1]);
  const mo = Number(m[2]);
  const y = Number(m[3]);
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysIn(y, mo) ? { d, m: mo, y } : null;
}
export const joinDate = (p: { d: number; m: number; y: number }) => `${pad(p.d)}.${pad(p.m)}.${p.y}`;

export interface DateFieldProps {
  label: string;
  /** "GG.AA.YYYY" or "" */
  value: string;
  onChange: (value: string) => void;
  /** first and last selectable year (inclusive) */
  minYear: number;
  maxYear: number;
  /** year shown when the field is empty */
  defaultYear?: number;
  error?: string | undefined;
  hint?: string | undefined;
  /** shows a "Clear" button in the window */
  clearable?: boolean;
}

/** Date input that opens a window with Day / Month / Year columns (no typing, no native picker). */
export function DateField({ label, value, onChange, minYear, maxYear, defaultYear, error, hint, clearable = true }: DateFieldProps) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;
  const parts = splitDate(value);
  const shown = parts ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(parts.y, parts.m - 1, parts.d))) : '';
  const describe = error ? tr(error) : hint;
  return (
    <View style={{ gap: t.spacing.xxs }}>
      <Text variant="label" tone="secondary">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown || tr('dateField.empty')}`}
        accessibilityHint={describe}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          minHeight: 48,
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.spacing.xs,
          paddingHorizontal: t.spacing.md,
          borderWidth: 1,
          borderRadius: t.radius.button,
          borderColor: error ? t.colors.danger : t.colors.border,
          backgroundColor: t.colors.surface,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <CalendarDays size={18} color={t.colors.textSecondary} />
        <Text style={{ flex: 1 }} tone={shown ? 'primary' : 'secondary'} numberOfLines={1}>
          {shown || tr('dateField.choose')}
        </Text>
      </Pressable>
      {describe ? (
        <Text variant="caption" tone={error ? 'danger' : 'secondary'}>
          {describe}
        </Text>
      ) : null}
      {open ? (
        <DateWindow
          title={label}
          initial={parts ?? { d: 1, m: 1, y: Math.min(maxYear, Math.max(minYear, defaultYear ?? new Date().getFullYear())) }}
          minYear={minYear}
          maxYear={maxYear}
          clearable={clearable && value !== ''}
          locale={locale}
          onClose={() => setOpen(false)}
          onDone={(v) => {
            onChange(v);
            setOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

function DateWindow({
  title,
  initial,
  minYear,
  maxYear,
  clearable,
  locale,
  onClose,
  onDone,
}: {
  title: string;
  initial: { d: number; m: number; y: number };
  minYear: number;
  maxYear: number;
  clearable: boolean;
  locale: string;
  onClose: () => void;
  onDone: (value: string) => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [sel, setSel] = useState(initial);
  const maxDay = daysIn(sel.y, sel.m);
  const day = Math.min(sel.d, maxDay);
  const monthNames = useMemo(() => {
    const f = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
    return Array.from({ length: 12 }, (_, i) => f.format(new Date(Date.UTC(2026, i, 15))));
  }, [locale]);
  const days = Array.from({ length: maxDay }, (_, i) => i + 1);
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('common.close')} onPress={onClose} style={{ flex: 1, backgroundColor: t.colors.scrim, justifyContent: 'center', padding: t.spacing.md }}>
        <Pressable
          onPress={() => undefined}
          style={{
            alignSelf: 'center',
            width: '100%',
            maxWidth: 420,
            padding: t.spacing.md,
            gap: t.spacing.sm,
            borderRadius: t.radius.sheet,
            backgroundColor: t.colors.surfaceRaised,
            ...sheetShadow,
          }}
        >
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
          <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
            <Column label={tr('dateField.day')} items={days.map((d) => ({ key: d, text: String(d) }))} selected={day} onSelect={(d) => setSel((s) => ({ ...s, d }))} flex={0.8} />
            <Column label={tr('dateField.month')} items={monthNames.map((n, i) => ({ key: i + 1, text: n }))} selected={sel.m} onSelect={(m) => setSel((s) => ({ ...s, m }))} flex={1.6} />
            <Column label={tr('dateField.year')} items={years.map((y) => ({ key: y, text: String(y) }))} selected={sel.y} onSelect={(y) => setSel((s) => ({ ...s, y }))} flex={1.1} />
          </View>
          <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
            {clearable ? (
              <View style={{ flex: 1 }}>
                <Button label={tr('dateField.clear')} variant="ghost" onPress={() => onDone('')} />
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Button label={tr('common.cancel')} variant="secondary" onPress={onClose} />
            </View>
            <View style={{ flex: 1 }}>
              <Button label={tr('dateField.done')} onPress={() => onDone(joinDate({ ...sel, d: day }))} />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Column({
  label,
  items,
  selected,
  onSelect,
  flex,
}: {
  label: string;
  items: { key: number; text: string }[];
  selected: number;
  onSelect: (key: number) => void;
  flex: number;
}) {
  const t = useTheme();
  const index = Math.max(0, items.findIndex((i) => i.key === selected));
  return (
    <View style={{ flex, gap: t.spacing.xxs }}>
      <Text variant="caption" tone="secondary" style={{ textAlign: 'center' }}>
        {label}
      </Text>
      <ScrollView
        style={{ height: ROW * VISIBLE_ROWS, borderRadius: t.radius.button, backgroundColor: t.colors.surfaceMuted }}
        contentOffset={{ x: 0, y: Math.max(0, (index - Math.floor(VISIBLE_ROWS / 2)) * ROW) }}
        showsVerticalScrollIndicator={false}
        accessibilityRole="list"
        accessibilityLabel={label}
      >
        {items.map((i) => {
          const on = i.key === selected;
          return (
            <Pressable
              key={i.key}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onSelect(i.key)}
              style={{ height: ROW, justifyContent: 'center', alignItems: 'center', marginHorizontal: t.spacing.xxs, borderRadius: t.radius.button, backgroundColor: on ? t.colors.primary : 'transparent' }}
            >
              <Text variant={on ? 'bodyStrong' : 'body'} style={on ? { color: t.colors.textOnPrimary } : undefined} numberOfLines={1}>
                {i.text}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
