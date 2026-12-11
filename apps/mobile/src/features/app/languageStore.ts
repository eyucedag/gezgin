import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import i18n, { SUPPORTED_LANGUAGES, deviceLanguage, type SupportedLanguage } from '../../lib/i18n';

export type LanguagePreference = 'system' | SupportedLanguage;

/** The language shown for a preference: the phone's (Turkish or English) unless one was chosen. */
export const resolveLanguage = (p: LanguagePreference): SupportedLanguage => (p === 'system' ? deviceLanguage() : p);

interface LanguageState {
  preference: LanguagePreference;
  hydrated: boolean;
  setPreference: (p: LanguagePreference) => void;
}

const apply = (p: LanguagePreference) => {
  const lng = resolveLanguage(p);
  if (i18n.language !== lng) void i18n.changeLanguage(lng);
};

/**
 * Per-device language choice (Settings → Language). Kept on the phone; the server only learns this phone's
 * notification language (features/push).
 */
export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      preference: 'system',
      hydrated: false,
      setPreference: (preference) => {
        apply(preference);
        set({ preference });
      },
    }),
    {
      name: 'gezgin.language.v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ preference: s.preference }),
      // A language removed in a later version falls back to the phone's.
      merge: (saved, current) => {
        const p = (saved as Partial<LanguageState> | undefined)?.preference;
        const preference: LanguagePreference = p && (p === 'system' || (SUPPORTED_LANGUAGES as readonly string[]).includes(p)) ? p : 'system';
        return { ...current, preference };
      },
      onRehydrateStorage: () => (state) => {
        apply(state?.preference ?? 'system');
        useLanguageStore.setState({ hydrated: true });
      },
    },
  ),
);
