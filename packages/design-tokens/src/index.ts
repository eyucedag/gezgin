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

/** Compact description of one colour theme in one scheme; the rest of SemanticColors is derived or shared. */
interface ThemeSpec {
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceMuted: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  primary: string;
  textOnPrimary: string;
  accent: string;
  primarySoft: string;
  selectedChip: string;
  header: string;
  onHeader: string;
  onHeaderMuted: string;
  tabActive: string;
  /** First tint pair follows the theme; the others are shared so icon colours stay recognisable. */
  tint: { bg: string; fg: string };
}

const sharedLight = {
  success: palette.success,
  warning: palette.warning,
  danger: palette.danger,
  info: palette.info,
  onDanger: palette.white,
  onWarning: '#1F1A10',
  scrim: 'rgba(0,0,0,0.35)',
  mediaBackdrop: '#000000',
  mediaControl: 'rgba(0,0,0,0.6)',
  onMedia: palette.white,
  tints: [
    { bg: '#DCE7F1', fg: '#2F6690' },
    { bg: '#F3DED3', fg: '#9A4F33' },
    { bg: '#F4E7C8', fg: '#8A5A12' },
    { bg: '#E8DDEE', fg: '#6B4C9A' },
  ],
} as const;

const sharedDark = {
  success: palette.darkSuccess,
  warning: '#E3B341',
  danger: palette.darkDanger,
  info: '#9CC3E6',
  onDanger: palette.darkBase,
  onWarning: '#1F1A10',
  scrim: 'rgba(0,0,0,0.55)',
  mediaBackdrop: '#000000',
  mediaControl: 'rgba(0,0,0,0.6)',
  onMedia: palette.white,
  tints: [
    { bg: '#24323F', fg: '#9CC3E6' },
    { bg: '#3B2A23', fg: '#E0A184' },
    { bg: '#3A3222', fg: '#E3B341' },
    { bg: '#322A3B', fg: '#C3A9E0' },
  ],
} as const;

const build = (spec: ThemeSpec, shared: typeof sharedLight | typeof sharedDark): SemanticColors => {
  const { tint, ...rest } = spec;
  // Cards look the same everywhere (owner consistency pass 2026-12-04): `surface` and `surfaceRaised` are one colour.
  return { ...shared, ...rest, surface: rest.surfaceRaised, tints: [tint, ...shared.tints] };
};

/**
 * Colour themes the user can pick in Settings (owner decision 2026-12-12: eight deep, cool-toned colours replace the earlier six; green is the default).
 * Values are the approved previews in docs/design/theme-eight-preview.html; tests check WCAG AA for each.
 */
export const THEME_NAMES = ['red', 'yellow', 'green', 'blue', 'orange', 'pink', 'purple', 'gray'] as const;
export type ThemeName = (typeof THEME_NAMES)[number];
export const DEFAULT_THEME: ThemeName = 'green';

export const themes: Record<ThemeName, Record<ColorScheme, SemanticColors>> = {
  red: {
    light: build(
      {
        background: '#ECEDF1', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', surfaceMuted: '#DBDEE3',
        textPrimary: '#1D2230', textSecondary: '#4A505E', border: '#D0D4DC',
        primary: '#841F2C', textOnPrimary: '#FFFFFF', accent: '#2E829E', primarySoft: '#EFDCDF', selectedChip: '#F2E3E5',
        header: '#841F2C', onHeader: '#F7F5EE', onHeaderMuted: '#D1D7E6', tabActive: '#A12636',
        tint: { bg: '#EFDCDF', fg: '#741B27' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#0D0F14', surface: '#22262F', surfaceRaised: '#22262F', surfaceMuted: '#2C303A',
        textPrimary: '#E8E5DD', textSecondary: '#ABAFBA', border: '#373C49',
        primary: '#D799A1', textOnPrimary: '#0E1320', accent: '#74C2DC', primarySoft: '#462529', selectedChip: '#462529',
        header: '#121621', onHeader: '#E8E5DD', onHeaderMuted: '#A7AEBE', tabActive: '#222B3F',
        tint: { bg: '#462529', fg: '#D799A1' },
      },
      sharedDark,
    ),
  },
  yellow: {
    light: build(
      {
        background: '#ECEDF1', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', surfaceMuted: '#DBDEE3',
        textPrimary: '#1D2230', textSecondary: '#4A505E', border: '#D0D4DC',
        primary: '#7A6000', textOnPrimary: '#FFFFFF', accent: '#2E509E', primarySoft: '#F5EDCB', selectedChip: '#F7F0D6',
        header: '#6B5500', onHeader: '#F7F5EE', onHeaderMuted: '#D1D7E6', tabActive: '#826700',
        tint: { bg: '#F5EDCB', fg: '#7A6000' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#0D0F14', surface: '#22262F', surfaceRaised: '#22262F', surfaceMuted: '#2C303A',
        textPrimary: '#E8E5DD', textSecondary: '#ABAFBA', border: '#373C49',
        primary: '#EBD25F', textOnPrimary: '#0E1320', accent: '#7493DC', primarySoft: '#4F4410', selectedChip: '#4F4410',
        header: '#121621', onHeader: '#E8E5DD', onHeaderMuted: '#A7AEBE', tabActive: '#222B3F',
        tint: { bg: '#4F4410', fg: '#EBD25F' },
      },
      sharedDark,
    ),
  },
  green: {
    light: build(
      {
        background: '#ECF1EF', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', surfaceMuted: '#DBE3E0',
        textPrimary: '#1D3028', textSecondary: '#4A5E55', border: '#D0DCD7',
        primary: '#21694A', textOnPrimary: '#FFFFFF', accent: '#9E482E', primarySoft: '#DEEDE7', selectedChip: '#E4F1EB',
        header: '#1F6144', onHeader: '#F7F5EE', onHeaderMuted: '#D1E6DD', tabActive: '#287C57',
        tint: { bg: '#DEEDE7', fg: '#226D4C' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#0D1411', surface: '#222F2A', surfaceRaised: '#222F2A', surfaceMuted: '#2C3A34',
        textPrimary: '#E8E5DD', textSecondary: '#ABBAB4', border: '#374941',
        primary: '#9ED2BB', textOnPrimary: '#0E2018', accent: '#DC8D74', primarySoft: '#284337', selectedChip: '#284337',
        header: '#12211B', onHeader: '#E8E5DD', onHeaderMuted: '#A7BEB4', tabActive: '#223F32',
        tint: { bg: '#284337', fg: '#9ED2BB' },
      },
      sharedDark,
    ),
  },
  blue: {
    light: build(
      {
        background: '#ECEEF1', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', surfaceMuted: '#DBDEE3',
        textPrimary: '#1D2530', textSecondary: '#4A525E', border: '#D0D5DC',
        primary: '#1D457C', textOnPrimary: '#FFFFFF', accent: '#9E662E', primarySoft: '#DCE4EF', selectedChip: '#E3E9F2',
        header: '#1D457C', onHeader: '#F7F5EE', onHeaderMuted: '#D1DAE6', tabActive: '#245599',
        tint: { bg: '#DCE4EF', fg: '#1B4074' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#0D1014', surface: '#22282F', surfaceRaised: '#22282F', surfaceMuted: '#2C323A',
        textPrimary: '#E8E5DD', textSecondary: '#ABB1BA', border: '#373E49',
        primary: '#99B2D7', textOnPrimary: '#0E1520', accent: '#DCA874', primarySoft: '#253346', selectedChip: '#253346',
        header: '#121821', onHeader: '#E8E5DD', onHeaderMuted: '#A7B1BE', tabActive: '#222E3F',
        tint: { bg: '#253346', fg: '#99B2D7' },
      },
      sharedDark,
    ),
  },
  orange: {
    light: build(
      {
        background: '#ECEDF1', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', surfaceMuted: '#DBDEE3',
        textPrimary: '#1D2230', textSecondary: '#4A505E', border: '#D0D4DC',
        primary: '#99420F', textOnPrimary: '#FFFFFF', accent: '#2E6F9E', primarySoft: '#F2E2D9', selectedChip: '#F5E8E1',
        header: '#99420F', onHeader: '#F7F5EE', onHeaderMuted: '#D1D7E6', tabActive: '#BA5012',
        tint: { bg: '#F2E2D9', fg: '#82380D' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#0D0F14', surface: '#22262F', surfaceRaised: '#22262F', surfaceMuted: '#2C303A',
        textPrimary: '#E8E5DD', textSecondary: '#ABAFBA', border: '#373C49',
        primary: '#E1AD8F', textOnPrimary: '#0E1320', accent: '#74B1DC', primarySoft: '#4C3020', selectedChip: '#4C3020',
        header: '#121621', onHeader: '#E8E5DD', onHeaderMuted: '#A7AEBE', tabActive: '#222B3F',
        tint: { bg: '#4C3020', fg: '#E1AD8F' },
      },
      sharedDark,
    ),
  },
  pink: {
    light: build(
      {
        background: '#ECEDF1', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', surfaceMuted: '#DBDEE3',
        textPrimary: '#1D2230', textSecondary: '#4A505E', border: '#D0D4DC',
        primary: '#8E2F61', textOnPrimary: '#FFFFFF', accent: '#2C9685', primarySoft: '#EDDEE6', selectedChip: '#F1E4EB',
        header: '#8E2F61', onHeader: '#F7F5EE', onHeaderMuted: '#D1D7E6', tabActive: '#A83874',
        tint: { bg: '#EDDEE6', fg: '#6B244A' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#0D0F14', surface: '#22262F', surfaceRaised: '#22262F', surfaceMuted: '#2C303A',
        textPrimary: '#E8E5DD', textSecondary: '#ABAFBA', border: '#373C49',
        primary: '#D19FB9', textOnPrimary: '#0E1320', accent: '#74DCCB', primarySoft: '#432836', selectedChip: '#432836',
        header: '#121621', onHeader: '#E8E5DD', onHeaderMuted: '#A7AEBE', tabActive: '#222B3F',
        tint: { bg: '#432836', fg: '#D19FB9' },
      },
      sharedDark,
    ),
  },
  purple: {
    light: build(
      {
        background: '#EEECF1', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', surfaceMuted: '#DFDBE3',
        textPrimary: '#261D30', textSecondary: '#534A5E', border: '#D6D0DC',
        primary: '#54327B', textOnPrimary: '#FFFFFF', accent: '#9E842E', primarySoft: '#E5DFEC', selectedChip: '#EAE5F0',
        header: '#54327B', onHeader: '#F7F5EE', onHeaderMuted: '#DBD1E6', tabActive: '#663D94',
        tint: { bg: '#E5DFEC', fg: '#452965' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#100D14', surface: '#28222F', surfaceRaised: '#28222F', surfaceMuted: '#332C3A',
        textPrimary: '#E8E5DD', textSecondary: '#B2ABBA', border: '#3F3749',
        primary: '#B6A3CD', textOnPrimary: '#160E20', accent: '#DCC474', primarySoft: '#352A41', selectedChip: '#352A41',
        header: '#191221', onHeader: '#E8E5DD', onHeaderMuted: '#B2A7BE', tabActive: '#2F223F',
        tint: { bg: '#352A41', fg: '#B6A3CD' },
      },
      sharedDark,
    ),
  },
  gray: {
    light: build(
      {
        background: '#ECEEF1', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', surfaceMuted: '#DBDEE3',
        textPrimary: '#1D2530', textSecondary: '#4A525E', border: '#D0D5DC',
        primary: '#40464F', textOnPrimary: '#FFFFFF', accent: '#9E532E', primarySoft: '#E4E5E7', selectedChip: '#E9EAEC',
        header: '#40464F', onHeader: '#F7F5EE', onHeaderMuted: '#D1DAE6', tabActive: '#505862',
        tint: { bg: '#E4E5E7', fg: '#40464F' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#0D1014', surface: '#22282F', surfaceRaised: '#22282F', surfaceMuted: '#2C323A',
        textPrimary: '#E8E5DD', textSecondary: '#ABB1BA', border: '#373E49',
        primary: '#B3B7BD', textOnPrimary: '#0E1520', accent: '#DC9774', primarySoft: '#333538', selectedChip: '#333538',
        header: '#121821', onHeader: '#E8E5DD', onHeaderMuted: '#A7B1BE', tabActive: '#222E3F',
        tint: { bg: '#333538', fg: '#B3B7BD' },
      },
      sharedDark,
    ),
  },
};

export const colors: Record<ColorScheme, SemanticColors> = themes[DEFAULT_THEME];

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
