import { useTranslation } from 'react-i18next';

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** "14:05" today, "Dün" yesterday, otherwise a short date — for the chat list. */
export function useShortTime() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : i18n.language;
  const clock = new Intl.DateTimeFormat(locale, { timeStyle: 'short' });
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  return (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    if (sameDay(d, now)) return clock.format(d);
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    if (sameDay(d, y)) return t('chat.yesterday');
    return date.format(d);
  };
}

/** Day separator label inside a chat: "Bugün", "Dün" or a long date. */
export function useDayLabel() {
  const { t, i18n } = useTranslation();
  const fmt = new Intl.DateTimeFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { dateStyle: 'long' });
  return (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    if (sameDay(d, now)) return t('chat.today');
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    if (sameDay(d, y)) return t('chat.yesterday');
    return fmt.format(d);
  };
}

export const isSameDay = (a: string, b: string) => sameDay(new Date(a), new Date(b));
