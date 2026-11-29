import {
  colors,
  fontFamily,
  fontSize,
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
  colors: SemanticColors;
  spacing: typeof spacing;
  radius: typeof radius;
  fontSize: typeof fontSize;
  fontFamily: typeof fontFamily;
  lineHeight: typeof lineHeight;
  motion: typeof motion;
  minTouchTarget: number;
}

export const buildTheme = (scheme: ColorScheme): Theme => ({
  scheme,
  colors: colors[scheme],
  spacing,
  radius,
  fontSize,
  fontFamily,
  lineHeight,
  motion,
  minTouchTarget,
});

const ThemeContext = createContext<Theme>(buildTheme('light'));

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const preference = useThemeStore((s) => s.preference);
  const scheme: ColorScheme = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
  const theme = useMemo(() => buildTheme(scheme), [scheme]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
