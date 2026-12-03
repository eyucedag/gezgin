/**
 * Gezgin design tokens — single source of truth.
 * Values come from docs/DESIGN_SYSTEM.md (approved 2026-11-29; softened "calm nature" palette approved 2026-12-02).
 * Do not change values without the project owner's approval.
 */

/** Raw UI palette. UI colors are never used as map category colors. */
export const palette = {
  forest: '#3A6553',
  sage: '#C5D5C3',
  offWhite: '#F4F2EB',
  sand: '#E6DFD0',
  terracotta: '#B96D50',
  anthracite: '#2A322F',
  slate: '#5C6763',
  borderSubtle: '#E2DCCE',
  success: '#2F7A4F',
  warning: '#B7791F',
  danger: '#B3261E',
  info: '#2F6690',
  white: '#FFFFFF',
  paper: '#FBFAF6',
  // dark theme
  darkBase: '#161B19',
  darkSurface: '#1E2522',
  darkRaised: '#27302C',
  darkText: '#E6E3DB',
  darkTextSecondary: '#A6AFAA',
  darkBorder: '#323C38',
  darkPrimary: '#96BCA8',
  darkAccent: '#D08B6E',
  darkDanger: '#F2B8B5',
  darkSuccess: '#7CC79A',
} as const;

export type ColorScheme = 'light' | 'dark';

export interface SemanticColors {
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceMuted: string;
  textPrimary: string;
  textSecondary: string;
  textOnPrimary: string;
  border: string;
  primary: string;
  /** Accent: large text / icons only on light backgrounds (contrast ~3.6:1). */
  accent: string;
  selectedChip: string;
  success: string;
  warning: string;
  danger: string;
  info: string;
  /** Header and tab bar (forest band) and the text / icons on it. */
  header: string;
  onHeader: string;
  onHeaderMuted: string;
  /** Soft tinted background for secondary buttons and selected states. */
  primarySoft: string;
  /** Text / icons on `danger` (112 button, unread badges, alert strip). */
  onDanger: string;
  /** Text / icons on `warning`. */
  onWarning: string;
  /** Selected tab in the bottom bar (on `header`). */
  tabActive: string;
  /** Dimmed backdrop behind bottom sheets. */
  scrim: string;
  /** Behind full-screen photos and videos, and small controls laid over a photo. */
  mediaBackdrop: string;
  mediaControl: string;
  /** Text and icons on mediaBackdrop / mediaControl. */
  onMedia: string;
  /** Soft colour pairs (background + icon) for icon circles. */
  tints: readonly { bg: string; fg: string }[];
}

export const colors: Record<ColorScheme, SemanticColors> = {
  light: {
    background: palette.offWhite,
    surface: '#EEF3EC',
    surfaceRaised: palette.paper,
    surfaceMuted: palette.sand,
    textPrimary: palette.anthracite,
    textSecondary: palette.slate,
    textOnPrimary: palette.offWhite,
    border: palette.borderSubtle,
    primary: palette.forest,
    accent: palette.terracotta,
    selectedChip: palette.sage,
    success: palette.success,
    warning: palette.warning,
    danger: palette.danger,
    info: palette.info,
    header: palette.forest,
    onHeader: palette.offWhite,
    onHeaderMuted: '#D6E0D9',
    primarySoft: '#DCE8DB',
    onDanger: palette.white,
    onWarning: '#1F1A10',
    tabActive: '#4A7764',
    scrim: 'rgba(0,0,0,0.35)',
    mediaBackdrop: '#000000',
    mediaControl: 'rgba(0,0,0,0.6)',
    onMedia: palette.white,
    tints: [
      { bg: '#DCE8DB', fg: '#2F5A47' },
      { bg: '#DCE7F1', fg: '#2F6690' },
      { bg: '#F3DED3', fg: '#9A4F33' },
      { bg: '#F4E7C8', fg: '#8A5A12' },
      { bg: '#E8DDEE', fg: '#6B4C9A' },
    ],
  },
  dark: {
    background: palette.darkBase,
    surface: '#1F2A25',
    surfaceRaised: palette.darkRaised,
    surfaceMuted: palette.darkRaised,
    textPrimary: palette.darkText,
    textSecondary: palette.darkTextSecondary,
    textOnPrimary: palette.darkBase,
    border: palette.darkBorder,
    primary: palette.darkPrimary,
    accent: palette.darkAccent,
    selectedChip: palette.darkRaised,
    success: palette.darkSuccess,
    warning: '#E3B341',
    danger: palette.darkDanger,
    info: '#9CC3E6',
    header: '#1C2A24',
    onHeader: palette.darkText,
    onHeaderMuted: '#9FB0A7',
    primarySoft: '#283A32',
    onDanger: palette.darkBase,
    onWarning: '#1F1A10',
    tabActive: '#25382F',
    scrim: 'rgba(0,0,0,0.55)',
    mediaBackdrop: '#000000',
    mediaControl: 'rgba(0,0,0,0.6)',
    onMedia: palette.white,
    tints: [
      { bg: '#283A32', fg: '#96BCA8' },
      { bg: '#24323F', fg: '#9CC3E6' },
      { bg: '#3B2A23', fg: '#E0A184' },
      { bg: '#3A3222', fg: '#E3B341' },
      { bg: '#322A3B', fg: '#C3A9E0' },
    ],
  },
};

/**
 * Map category color families (separate token family from UI colors).
 * Used from Phase 2. `work` is reserved for v2.
 */
export const categoryColors = {
  accommodation: { base: '#9A4A2E', tones: ['#7B3A24', '#B5603C', '#C2814F', '#8C6A4B'] },
  travel_needs: { base: '#1E6FB0', tones: ['#13889A', '#2A8BD0', '#0F6E78', '#4F6FA8', '#5A86B5'] },
  nature: { base: '#2E8540', tones: ['#1D5E2C', '#48A35A', '#5C8A2E', '#2F7D64'] },
  culture: { base: '#B8860B', tones: ['#9C7410', '#CFA22A', '#A9821F', '#D6A93A'] },
  work: { base: '#6B4C9A', tones: ['#563D80', '#8566B8', '#7A5AA6'] },
  emergency: { base: '#C8102E', tones: ['#A50D25', '#E0313F'] },
  travelerDiscovery: { base: '#9C2C77', tones: [] },
} as const;

/**
 * Profile accent colours a user can pick (cover band / avatar ring). Only approved palette colours, used as
 * decoration (no text on them). Keys must match the DB check on profiles.accent (migration 0012).
 */
export const profileAccents = {
  forest: palette.forest,
  terracotta: palette.terracotta,
  slate: palette.slate,
  info: palette.info,
  success: palette.success,
  warning: palette.warning,
} as const;
export type ProfileAccent = keyof typeof profileAccents;

export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { chip: 999, button: 12, card: 16, sheet: 24 } as const;

export const fontSize = { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, xxl: 28, display: 34 } as const;

/** Line height: roomy for reading sizes, tighter for headings so titles do not float in empty space. */
export const lineHeight = (size: number): number => Math.round(size * (size >= 20 ? 1.25 : 1.4));

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const motion = { fast: 150, normal: 200, slow: 250 } as const;

/** Minimum touch target (pt). */
export const minTouchTarget = 44;

// ---- Contrast utilities (used by tests to guard token changes) ----

const channel = (hex: string, offset: number): number => {
  const v = parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

export const relativeLuminance = (hex: string): number => {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error(`Invalid hex color: ${hex}`);
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
};

export const contrastRatio = (a: string, b: string): number => {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
};
