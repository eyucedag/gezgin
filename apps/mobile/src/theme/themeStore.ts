import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_THEME, THEME_NAMES, type ThemeName } from '@gezgin/design-tokens';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemePreference = 'system' | 'light' | 'dark';

interface ThemeState {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  /** Colour theme (forest / sea / sunset). */
  palette: ThemeName;
  setPalette: (p: ThemeName) => void;
}

/** Per-device UI preference (not synced to the server). */
export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      preference: 'system',
      setPreference: (preference) => set({ preference }),
      palette: DEFAULT_THEME,
      setPalette: (palette) => set({ palette }),
    }),
    {
      name: 'gezgin.theme',
      storage: createJSONStorage(() => AsyncStorage),
      // A theme removed in a later version falls back to the default.
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<ThemeState>;
        const palette = THEME_NAMES.find((n) => n === s.palette) ?? DEFAULT_THEME;
        return { ...current, ...s, palette };
      },
    },
  ),
);
