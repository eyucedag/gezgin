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
 * Colour themes the user can pick in Settings (owner decision 2026-12-04; forest is the default).
 * Values are the approved previews in docs/design/theme-preview.html; tests check WCAG AA for each.
 */
export const THEME_NAMES = ['forest', 'sea', 'sunset', 'olive', 'glacier', 'lavender'] as const;
export type ThemeName = (typeof THEME_NAMES)[number];
export const DEFAULT_THEME: ThemeName = 'forest';

export const themes: Record<ThemeName, Record<ColorScheme, SemanticColors>> = {
  forest: {
    light: build(
      {
        background: palette.offWhite, surface: '#EDF3EE', surfaceRaised: palette.white, surfaceMuted: palette.sand,
        textPrimary: '#24302B', textSecondary: '#55625C', border: '#DED8C9',
        primary: '#2F6650', textOnPrimary: palette.white, accent: '#B4613F', primarySoft: '#DCEADF', selectedChip: '#E3EFE5',
        header: '#2F6650', onHeader: '#F7F5EE', onHeaderMuted: '#D3E2D8', tabActive: '#3D705A',
        tint: { bg: '#DCEADF', fg: '#2C5C47' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#141A17', surface: '#1B2420', surfaceRaised: '#1F2824', surfaceMuted: '#27302C',
        textPrimary: '#E8E5DD', textSecondary: '#A9B3AD', border: '#33403A',
        primary: '#9CC7B0', textOnPrimary: '#122019', accent: '#E0946F', primarySoft: '#263A30', selectedChip: '#263A30',
        header: '#18261F', onHeader: '#E8E5DD', onHeaderMuted: '#A2B5AA', tabActive: '#28402F',
        tint: { bg: '#263A30', fg: '#9CC7B0' },
      },
      sharedDark,
    ),
  },
  sea: {
    light: build(
      {
        background: '#F1F4F4', surface: '#E8F0F2', surfaceRaised: palette.white, surfaceMuted: '#DCE6E8',
        textPrimary: '#1F2C33', textSecondary: '#4F616A', border: '#D4DEE0',
        primary: '#1D5A70', textOnPrimary: palette.white, accent: '#C2553A', primarySoft: '#D7E8EE', selectedChip: '#DDEDF2',
        header: '#1D5A70', onHeader: '#F4F8F9', onHeaderMuted: '#CFE1E8', tabActive: '#34748B',
        tint: { bg: '#D7E8EE', fg: '#1D5A70' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#11181B', surface: '#172126', surfaceRaised: '#1B252A', surfaceMuted: '#243138',
        textPrimary: '#E3E9EB', textSecondary: '#A3B2B8', border: '#2E3D44',
        primary: '#8CC5DA', textOnPrimary: '#0F1E25', accent: '#EE9378', primarySoft: '#1F3640', selectedChip: '#1F3640',
        header: '#14232A', onHeader: '#E3E9EB', onHeaderMuted: '#9FB5BE', tabActive: '#21404C',
        tint: { bg: '#1F3640', fg: '#8CC5DA' },
      },
      sharedDark,
    ),
  },
  sunset: {
    // Orange dusk (owner feedback 2026-12-05: "turuncumsu olmalı").
    light: build(
      {
        background: '#F7F1EB', surface: palette.white, surfaceRaised: palette.white, surfaceMuted: '#EDE0D5',
        textPrimary: '#2F2520', textSecondary: '#64554D', border: '#E6D7CB',
        primary: '#9E4224', textOnPrimary: palette.white, accent: '#7A3E5D', primarySoft: '#F7E2D7', selectedChip: '#F9E7DD',
        header: '#A4482A', onHeader: '#FFF8F2', onHeaderMuted: '#FBE3D6', tabActive: '#8A381D',
        tint: { bg: '#F7E2D7', fg: '#8E3A1F' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#1A1411', surface: '#251C17', surfaceRaised: '#251C17', surfaceMuted: '#30241D',
        textPrimary: '#F0E7E1', textSecondary: '#BBA99E', border: '#43342B',
        primary: '#F2A97E', textOnPrimary: '#2A140A', accent: '#E2A8C4', primarySoft: '#3D261B', selectedChip: '#3D261B',
        header: '#2C1A12', onHeader: '#F0E7E1', onHeaderMuted: '#CDB1A2', tabActive: '#4A2C1E',
        tint: { bg: '#3D261B', fg: '#F2A97E' },
      },
      sharedDark,
    ),
  },
  olive: {
    light: build(
      {
        background: '#F5F3EA', surface: '#EEF0E2', surfaceRaised: palette.white, surfaceMuted: '#E4E1CF',
        textPrimary: '#2B2C22', textSecondary: '#5C5D4E', border: '#DFDBC8',
        primary: '#4F5B24', textOnPrimary: palette.white, accent: '#9A5F0E', primarySoft: '#E6E9D2', selectedChip: '#ECEFD9',
        header: '#4F5B24', onHeader: '#F8F7EE', onHeaderMuted: '#E0E4CB', tabActive: '#5F6C30',
        tint: { bg: '#E6E9D2', fg: '#4F5B24' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#16170F', surface: '#1D1F15', surfaceRaised: '#222419', surfaceMuted: '#2C2F20',
        textPrimary: '#ECEADF', textSecondary: '#B1B19F', border: '#3A3C2C',
        primary: '#C4CF8E', textOnPrimary: '#1C2009', accent: '#E9B866', primarySoft: '#303520', selectedChip: '#303520',
        header: '#1E2113', onHeader: '#ECEADF', onHeaderMuted: '#B9BEA0', tabActive: '#343A21',
        tint: { bg: '#303520', fg: '#C4CF8E' },
      },
      sharedDark,
    ),
  },
  glacier: {
    light: build(
      {
        background: '#F2F4F6', surface: '#E9EEF3', surfaceRaised: palette.white, surfaceMuted: '#DDE3E9',
        textPrimary: '#1F262D', textSecondary: '#4E5964', border: '#D6DCE2',
        primary: '#3A5068', textOnPrimary: palette.white, accent: '#0F7470', primarySoft: '#DCE4EC', selectedChip: '#E2E9F0',
        header: '#3A5068', onHeader: '#F5F7F9', onHeaderMuted: '#D5DEE7', tabActive: '#4D6680',
        tint: { bg: '#DCE4EC', fg: '#3A5068' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#12161A', surface: '#181E23', surfaceRaised: '#1C2228', surfaceMuted: '#262E36',
        textPrimary: '#E4E8EC', textSecondary: '#A6B0BA', border: '#303943',
        primary: '#A9C1DA', textOnPrimary: '#14202C', accent: '#6FD0C8', primarySoft: '#233140', selectedChip: '#233140',
        header: '#17202A', onHeader: '#E4E8EC', onHeaderMuted: '#A5B4C3', tabActive: '#26384A',
        tint: { bg: '#233140', fg: '#A9C1DA' },
      },
      sharedDark,
    ),
  },
  lavender: {
    light: build(
      {
        background: '#F5F3F7', surface: '#EFEBF4', surfaceRaised: palette.white, surfaceMuted: '#E4DFEB',
        textPrimary: '#28242E', textSecondary: '#5B5563', border: '#DFD9E5',
        primary: '#5B4A85', textOnPrimary: palette.white, accent: '#3F6B4E', primarySoft: '#E6E0F0', selectedChip: '#ECE6F4',
        header: '#5B4A85', onHeader: '#F8F6FB', onHeaderMuted: '#E0D9EC', tabActive: '#6E5C99',
        tint: { bg: '#E6E0F0', fg: '#5B4A85' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#16141B', surface: '#1C1922', surfaceRaised: '#211E28', surfaceMuted: '#2B2733',
        textPrimary: '#EAE6EF', textSecondary: '#AFA8B9', border: '#37323F',
        primary: '#C7B8EC', textOnPrimary: '#1F1830', accent: '#9CC7B0', primarySoft: '#2F2840', selectedChip: '#2F2840',
        header: '#1D1926', onHeader: '#EAE6EF', onHeaderMuted: '#B3AAC4', tabActive: '#342B47',
        tint: { bg: '#2F2840', fg: '#C7B8EC' },
      },
      sharedDark,
    ),
  },
};

/** The default theme's colours (web admin and older imports). */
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
