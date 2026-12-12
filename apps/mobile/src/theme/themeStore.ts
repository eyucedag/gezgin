import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_THEME, THEME_NAMES, type ThemeName } from '@gezgin/design-tokens';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemePreference = 'system' | 'light' | 'dark';

interface ThemeState {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  /** Colour theme (red / green / blue / orange / pink / purple / gray). */
  palette: ThemeName;
  setPalette: (p: ThemeName) => void;
}

/** Themes replaced on 2026-12-12 map to the nearest new colour, so nobody lands on a surprise default. */
export const LEGACY_THEMES: Record<string, ThemeName> = {
  forest: 'green',
  olive: 'green',
  sea: 'blue',
  glacier: 'blue',
  sunset: 'orange',
  yellow: 'orange',
  lavender: 'purple',
};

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
      // A theme removed in a later version maps to the nearest new one, else the default.
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<ThemeState>;
        const palette = THEME_NAMES.find((n) => n === s.palette) ?? LEGACY_THEMES[String(s.palette)] ?? DEFAULT_THEME;
        return { ...current, ...s, palette };
      },
    },
  ),
);
