import {
  DEFAULT_THEME,
  themes,
  type ThemeName,
  fontFamily,
  fontSize,
  headingSize,
  lineHeight,
  minTouchTarget,
  motion,
  radius,
  spacing,
  type ColorScheme,
  type SemanticColors,
} from '@gezgin/design-tokens';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { useThemeStore } from './themeStore';

export interface Theme {
  scheme: ColorScheme;
  name: ThemeName;
  colors: SemanticColors;
  spacing: typeof spacing;
  radius: typeof radius;
  fontSize: typeof fontSize;
  headingSize: typeof headingSize;
  fontFamily: typeof fontFamily;
  lineHeight: typeof lineHeight;
  motion: typeof motion;
  minTouchTarget: number;
}

export const buildTheme = (scheme: ColorScheme, name: ThemeName = DEFAULT_THEME): Theme => ({
  scheme,
  name,
  colors: themes[name][scheme],
  spacing,
  radius,
  fontSize,
  headingSize,
  fontFamily,
  lineHeight,
  motion,
  minTouchTarget,
});

const ThemeContext = createContext<Theme>(buildTheme('light'));

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const preference = useThemeStore((s) => s.preference);
  const name = useThemeStore((s) => s.palette);
  const scheme: ColorScheme = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const theme = useMemo(() => buildTheme(scheme, name), [scheme, name]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
