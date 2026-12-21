import { usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

export interface UnsavedChangesOptions {
  /** True while the screen holds changes that would be lost. */
  dirty: boolean;
  /** Runs the screen's own save; on success the screen calls `leave(...)` to go back. */
  onSave: () => void;
  /** i18n key for the save choice when the screen's button says something else (e.g. "Gönder"). */
  saveLabelKey?: string;
}

/**
 * Asks "save or discard?" when the user leaves a screen with unsaved changes (back button, swipe, hardware back).
 * Returns `leave(fn)`: lifts the guard and then runs `fn` (use it for navigation after a successful save).
 */
export type LeaveFn = ((fn: () => void) => void) & {
  /**
   * Call after a successful save. If the save was started from the "save or discard?" prompt the user was on the way out,
   * so leaving continues; otherwise (the Save button) the screen stays and `stay` runs (e.g. show "Saved").
   */
  afterSave: (stay: () => void) => void;
};

export function useUnsavedChanges({ dirty, onSave, saveLabelKey }: UnsavedChangesOptions): LeaveFn {
  const { t } = useTranslation();
  const [released, setReleased] = useState(false);
  const pending = useRef<(() => void) | null>(null);
  const resume = useRef<(() => void) | null>(null);

  // Navigation may only continue after a render with the guard off, hence the ref + effect.
  useEffect(() => {
    if (!released) return;
    const fn = pending.current;
    pending.current = null;
    fn?.();
  }, [released]);

  const leave = useCallback(
    (fn: () => void) => {
      if (released) {
        fn();
        return;
      }
      pending.current = fn;
      setReleased(true);
    },
    [released],
  );

  usePreventRemove(dirty && !released, ({ repeat }) => {
    Alert.alert(t('unsaved.title'), t('unsaved.body'), [
      { text: t('unsaved.stay'), style: 'cancel' },
      { text: t('unsaved.discard'), style: 'destructive', onPress: () => leave(repeat) },
      {
        text: t(saveLabelKey ?? 'common.save'),
        onPress: () => {
          resume.current = repeat;
          onSave();
        },
      },
    ]);
  });

  const afterSave = useCallback(
    (stay: () => void) => {
      const r = resume.current;
      resume.current = null;
      if (r) leave(r);
      else stay();
    },
    [leave],
  );

  return Object.assign(leave, { afterSave });
}
