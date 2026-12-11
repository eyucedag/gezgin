import { localeTag } from '../../lib/i18n';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { CalendarDays } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, Pressable, View } from 'react-native';
import { useTheme } from '../../theme';
import { Button } from './Button';
import { sheetShadow } from './cardShadow';
import { Text } from './Text';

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
/** Local noon avoids the picked day shifting with time zones. */
const toDate = (p: { d: number; m: number; y: number }) => new Date(p.y, p.m - 1, p.d, 12);
const fromDate = (d: Date) => joinDate({ d: d.getDate(), m: d.getMonth() + 1, y: d.getFullYear() });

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
  /** offers "Clear" in the picker */
  clearable?: boolean;
  /** Android: open on the year list (far-away years such as a birth date) */
  startOnYear?: boolean;
  /** earliest selectable day, "GG.AA.YYYY" (e.g. a route's end on or after its start); also where an empty picker opens */
  minDate?: string;
}

/** Date input that opens the phone's own date picker (Android dialog, iOS wheel in a window). */
export function DateField({ label, value, onChange, minYear, maxYear, defaultYear, error, hint, clearable = true, startOnYear = false, minDate }: DateFieldProps) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const [iosOpen, setIosOpen] = useState(false);
  const locale = localeTag(i18n.language);
  const parts = splitDate(value);
  const shown = parts
    ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(parts.y, parts.m - 1, parts.d)))
    : '';
  const describe = error ? tr(error) : hint;
  const minParts = minDate ? splitDate(minDate) : null;
  const min = minParts ? toDate({ ...minParts }) : new Date(minYear, 0, 1);
  min.setHours(0, 0, 0, 0);
  const max = new Date(maxYear, 11, 31, 23, 59);
  const now = new Date();
  const fallbackYear = Math.min(maxYear, Math.max(minYear, defaultYear ?? now.getFullYear()));
  const initial = parts ? toDate(parts) : minParts ? toDate(minParts) : new Date(fallbackYear, fallbackYear === now.getFullYear() ? now.getMonth() : 0, fallbackYear === now.getFullYear() ? now.getDate() : 1, 12);
  const canClear = clearable && value !== '';

  const open = () => {
    if (Platform.OS !== 'android') {
      setIosOpen(true);
      return;
    }
    DateTimePickerAndroid.open({
      mode: 'date',
      value: initial,
      minimumDate: min,
      maximumDate: max,
      startOnYearSelection: startOnYear,
      positiveButton: { label: tr('dateField.done') },
      negativeButton: { label: tr('common.cancel') },
      ...(canClear ? { neutralButton: { label: tr('dateField.clear') } } : {}),
      onChange: (event, date) => {
        if (event.type === 'set' && date) onChange(fromDate(date));
        else if (event.type === 'neutralButtonPressed') onChange('');
      },
    });
  };

  return (
    <View style={{ gap: t.spacing.xxs }}>
      <Text variant="label" tone="secondary">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown || tr('dateField.empty')}`}
        accessibilityHint={describe}
        onPress={open}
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
      {iosOpen ? (
        <IosDateWindow
          title={label}
          initial={initial}
          min={min}
          max={max}
          locale={locale}
          clearable={canClear}
          onClose={() => setIosOpen(false)}
          onDone={(v) => {
            onChange(v);
            setIosOpen(false);
          }}
        />
      ) : null}
    </View>
  );
}

/** iOS: the system date wheel (day · month · year) in a centred window with Clear / Cancel / Done. */
function IosDateWindow({
  title,
  initial,
  min,
  max,
  locale,
  clearable,
  onClose,
  onDone,
}: {
  title: string;
  initial: Date;
  min: Date;
  max: Date;
  locale: string;
  clearable: boolean;
  onClose: () => void;
  onDone: (value: string) => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [picked, setPicked] = useState(initial);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('common.close')} onPress={onClose} style={{ flex: 1, backgroundColor: t.colors.scrim, justifyContent: 'center', padding: t.spacing.md }}>
        <Pressable
          accessible={false}
          onPress={() => undefined}
          style={{ alignSelf: 'center', width: '100%', maxWidth: 420, padding: t.spacing.md, gap: t.spacing.sm, borderRadius: t.radius.sheet, backgroundColor: t.colors.surfaceRaised, ...sheetShadow }}
        >
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
          <DateTimePicker
            mode="date"
            display="spinner"
            value={picked}
            minimumDate={min}
            maximumDate={max}
            locale={locale}
            themeVariant={t.scheme}
            textColor={t.colors.textPrimary}
            onValueChange={(_, d) => setPicked(d)}
          />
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
              <Button label={tr('dateField.done')} onPress={() => onDone(fromDate(picked))} />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
