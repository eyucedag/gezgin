import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { InlineMessage } from './StateViews';

/** "Saved." message for screens that stay open after saving; it disappears as soon as the user edits again. */
export function useSavedNotice(dirty: boolean): { notice: ReactNode; markSaved: () => void } {
  const { t } = useTranslation();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (dirty) setSaved(false);
  }, [dirty]);
  const markSaved = useCallback(() => setSaved(true), []);
  return { notice: saved && !dirty ? <InlineMessage tone="success" text={t('common.savedNotice')} /> : null, markSaved };
}
