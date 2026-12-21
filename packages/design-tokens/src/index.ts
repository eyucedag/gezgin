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
  /** Header band gradient ends (derived from `header`; `onHeader` stays readable on both). */
  headerFrom: string;
  headerTo: string;
  /** Lighter top of the primary button gradient (`textOnPrimary` stays readable on it). */
  primaryLight: string;
  /** Hairline around cards and the ring around icon circles / soft buttons (derived from the theme). */
  cardBorder: string;
  ring: string;
  /** Soft glow under the primary button and the selected tab. */
  glow: string;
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

/** Linear blend of two #RRGGBB colours (`t` = 0 gives `a`, 1 gives `b`). */
export const mixHex = (a: string, b: string, t: number): string => {
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
};

const build = (spec: ThemeSpec, shared: typeof sharedLight | typeof sharedDark): SemanticColors => {
  const { tint, ...rest } = spec;
  const dark = shared === sharedDark;
  // Rich look (owner decision 2026-12-21): gradient ends, borders and glows are derived so every theme gets them.
  const derived = {
    headerFrom: mixHex(rest.header, '#FFFFFF', dark ? 0.06 : 0.35),
    headerTo: dark ? mixHex(rest.header, '#000000', 0.25) : mixHex(rest.header, rest.primary, 0.12),
    primaryLight: mixHex(rest.primary, '#FFFFFF', dark ? 0.12 : 0.1),
    cardBorder: mixHex(rest.border, rest.primary, 0.12),
    ring: mixHex(rest.primarySoft, rest.primary, 0.3),
    glow: `${rest.primary}${dark ? '66' : '55'}`,
  };
  // Cards look the same everywhere (owner consistency pass 2026-12-04): `surface` and `surfaceRaised` are one colour.
  return { ...shared, ...rest, ...derived, surface: rest.surfaceRaised, tints: [tint, ...shared.tints] };
};

/**
 * Colour themes the user can pick in Settings (owner decision 2026-12-12: seven pastel colours with separately designed light and dark schemes; green is the default).
 * Light: pastel header with dark text, mid-tone primary. Dark: bright pastel primary. Preview: docs/design/theme-pastel-preview.html; tests check WCAG AA for each.
 */
export const THEME_NAMES = ['red', 'orange', 'green', 'blue', 'purple', 'pink', 'gray'] as const;
export type ThemeName = (typeof THEME_NAMES)[number];
export const DEFAULT_THEME: ThemeName = 'green';

export const themes: Record<ThemeName, Record<ColorScheme, SemanticColors>> = {
  red: {
    light: build(
      {
        background: '#F9F0F1',
        surface: '#FFFFFF',
        surfaceRaised: '#FFFFFF',
        surfaceMuted: '#F2E3E5',
        textPrimary: '#30171A',
        textSecondary: '#694F52',
        border: '#E8D4D6',
        primary: '#8C212D',
        textOnPrimary: '#FFFFFF',
        accent: '#27889B',
        primarySoft: '#F8D8DC',
        selectedChip: '#FAE1E4',
        header: '#F6ACB5',
        onHeader: '#301216',
        onHeaderMuted: '#5D3237',
        tabActive: '#F17E8C',
        tint: { bg: '#F8D8DC', fg: '#8C212D' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#1A0F10',
        surface: '#2D1F21',
        surfaceRaised: '#2D1F21',
        surfaceMuted: '#39282A',
        textPrimary: '#ECEAF2',
        textSecondary: '#C0AFB1',
        border: '#463436',
        primary: '#F395A0',
        textOnPrimary: '#240F12',
        accent: '#97DEED',
        primarySoft: '#462529',
        selectedChip: '#462529',
        header: '#271618',
        onHeader: '#ECEAF2',
        onHeaderMuted: '#BDA8AA',
        tabActive: '#402629',
        tint: { bg: '#462529', fg: '#F395A0' },
      },
      sharedDark,
    ),
  },
  orange: {
    light: build(
      {
        background: '#F9F4F0',
        surface: '#FFFFFF',
        surfaceRaised: '#FFFFFF',
        surfaceMuted: '#F2E9E3',
        textPrimary: '#302017',
        textSecondary: '#69584F',
        border: '#E8DBD4',
        primary: '#884620',
        textOnPrimary: '#FFFFFF',
        accent: '#276B9B',
        primarySoft: '#F8E4D8',
        selectedChip: '#FAEAE1',
        header: '#F6C7AC',
        onHeader: '#301D12',
        onHeaderMuted: '#5D4232',
        tabActive: '#F1A87E',
        tint: { bg: '#F8E4D8', fg: '#884620' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#1A130F',
        surface: '#2D241F',
        surfaceRaised: '#2D241F',
        surfaceMuted: '#392E28',
        textPrimary: '#ECEAF2',
        textSecondary: '#C0B5AF',
        border: '#463B34',
        primary: '#F3B895',
        textOnPrimary: '#24170F',
        accent: '#97C9ED',
        primarySoft: '#463125',
        selectedChip: '#463125',
        header: '#271C16',
        onHeader: '#ECEAF2',
        onHeaderMuted: '#BDB0A8',
        tabActive: '#402F26',
        tint: { bg: '#463125', fg: '#F3B895' },
      },
      sharedDark,
    ),
  },
  green: {
    light: build(
      {
        background: '#F0F9F4',
        surface: '#FFFFFF',
        surfaceRaised: '#FFFFFF',
        surfaceMuted: '#E3F2EA',
        textPrimary: '#173023',
        textSecondary: '#4F695B',
        border: '#D4E8DD',
        primary: '#1B7444',
        textOnPrimary: '#FFFFFF',
        accent: '#9B2761',
        primarySoft: '#D8F8E7',
        selectedChip: '#E1FAEC',
        header: '#ACF6CF',
        onHeader: '#123020',
        onHeaderMuted: '#325D46',
        tabActive: '#7EF1B4',
        tint: { bg: '#D8F8E7', fg: '#1B7444' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#0F1A14',
        surface: '#1F2D26',
        surfaceRaised: '#1F2D26',
        surfaceMuted: '#283930',
        textPrimary: '#ECEAF2',
        textSecondary: '#AFC0B7',
        border: '#34463D',
        primary: '#95F3C1',
        textOnPrimary: '#0F2419',
        accent: '#ED97C2',
        primarySoft: '#254634',
        selectedChip: '#254634',
        header: '#16271E',
        onHeader: '#ECEAF2',
        onHeaderMuted: '#A8BDB2',
        tabActive: '#264032',
        tint: { bg: '#254634', fg: '#95F3C1' },
      },
      sharedDark,
    ),
  },
  blue: {
    light: build(
      {
        background: '#F0F4F9',
        surface: '#FFFFFF',
        surfaceRaised: '#FFFFFF',
        surfaceMuted: '#E3EAF2',
        textPrimary: '#172330',
        textSecondary: '#4F5B69',
        border: '#D4DDE8',
        primary: '#21538C',
        textOnPrimary: '#FFFFFF',
        accent: '#9B6127',
        primarySoft: '#D8E7F8',
        selectedChip: '#E1ECFA',
        header: '#ACCFF6',
        onHeader: '#122030',
        onHeaderMuted: '#32465D',
        tabActive: '#7EB4F1',
        tint: { bg: '#D8E7F8', fg: '#21538C' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#0F141A',
        surface: '#1F262D',
        surfaceRaised: '#1F262D',
        surfaceMuted: '#283039',
        textPrimary: '#ECEAF2',
        textSecondary: '#AFB7C0',
        border: '#343D46',
        primary: '#95C1F3',
        textOnPrimary: '#0F1924',
        accent: '#EDC297',
        primarySoft: '#253446',
        selectedChip: '#253446',
        header: '#161E27',
        onHeader: '#ECEAF2',
        onHeaderMuted: '#A8B2BD',
        tabActive: '#263240',
        tint: { bg: '#253446', fg: '#95C1F3' },
      },
      sharedDark,
    ),
  },
  purple: {
    light: build(
      {
        background: '#F4F0F9',
        surface: '#FFFFFF',
        surfaceRaised: '#FFFFFF',
        surfaceMuted: '#EAE3F2',
        textPrimary: '#221730',
        textSecondary: '#5A4F69',
        border: '#DDD4E8',
        primary: '#50218C',
        textOnPrimary: '#FFFFFF',
        accent: '#9B8827',
        primarySoft: '#E6D8F8',
        selectedChip: '#EBE1FA',
        header: '#CCACF6',
        onHeader: '#1F1230',
        onHeaderMuted: '#45325D',
        tabActive: '#B07EF1',
        tint: { bg: '#E6D8F8', fg: '#50218C' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#140F1A',
        surface: '#251F2D',
        surfaceRaised: '#251F2D',
        surfaceMuted: '#2F2839',
        textPrimary: '#ECEAF2',
        textSecondary: '#B6AFC0',
        border: '#3C3446',
        primary: '#BE95F3',
        textOnPrimary: '#180F24',
        accent: '#EDDE97',
        primarySoft: '#332546',
        selectedChip: '#332546',
        header: '#1D1627',
        onHeader: '#ECEAF2',
        onHeaderMuted: '#B1A8BD',
        tabActive: '#312640',
        tint: { bg: '#332546', fg: '#BE95F3' },
      },
      sharedDark,
    ),
  },
  pink: {
    light: build(
      {
        background: '#F9F0F6',
        surface: '#FFFFFF',
        surfaceRaised: '#FFFFFF',
        surfaceMuted: '#F2E3ED',
        textPrimary: '#301727',
        textSecondary: '#694F5F',
        border: '#E8D4E1',
        primary: '#8C2165',
        textOnPrimary: '#FFFFFF',
        accent: '#279B61',
        primarySoft: '#F8D8EC',
        selectedChip: '#FAE1F0',
        header: '#F6ACDB',
        onHeader: '#301225',
        onHeaderMuted: '#5D324D',
        tabActive: '#F17EC7',
        tint: { bg: '#F8D8EC', fg: '#8C2165' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#1A0F16',
        surface: '#2D1F28',
        surfaceRaised: '#2D1F28',
        surfaceMuted: '#392833',
        textPrimary: '#ECEAF2',
        textSecondary: '#C0AFBA',
        border: '#463440',
        primary: '#F395D1',
        textOnPrimary: '#240F1C',
        accent: '#97EDC2',
        primarySoft: '#46253A',
        selectedChip: '#46253A',
        header: '#271621',
        onHeader: '#ECEAF2',
        onHeaderMuted: '#BDA8B5',
        tabActive: '#402637',
        tint: { bg: '#46253A', fg: '#F395D1' },
      },
      sharedDark,
    ),
  },
  gray: {
    light: build(
      {
        background: '#F4F4F6',
        surface: '#FFFFFF',
        surfaceRaised: '#FFFFFF',
        surfaceMuted: '#E9EAEC',
        textPrimary: '#212326',
        textSecondary: '#595B5E',
        border: '#DCDDE0',
        primary: '#51555C',
        textOnPrimary: '#FFFFFF',
        accent: '#886E3A',
        primarySoft: '#E5E7EB',
        selectedChip: '#EBECF0',
        header: '#CED0D4',
        onHeader: '#1E2024',
        onHeaderMuted: '#43464C',
        tabActive: '#B3B6BC',
        tint: { bg: '#E5E7EB', fg: '#51555C' },
      },
      sharedLight,
    ),
    dark: build(
      {
        background: '#131415',
        surface: '#252628',
        surfaceRaised: '#252628',
        surfaceMuted: '#2F3032',
        textPrimary: '#ECEAF2',
        textSecondary: '#B6B7B9',
        border: '#3B3D3F',
        primary: '#C1C3C8',
        textOnPrimary: '#17191C',
        accent: '#C7C3BD',
        primarySoft: '#323439',
        selectedChip: '#323439',
        header: '#1D1E20',
        onHeader: '#ECEAF2',
        onHeaderMuted: '#B0B2B5',
        tabActive: '#303236',
        tint: { bg: '#323439', fg: '#C1C3C8' },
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

export const radius = { chip: 999, button: 14, card: 20, sheet: 28 } as const;

export const fontSize = { xs: 12, sm: 14, md: 16, lg: 18, xl: 22, xxl: 28, display: 34 } as const;

/** Sizes of the three heading variants (Fraunces); body text keeps `fontSize`. */
export const headingSize = { display: 32, title: 24, heading: 19 } as const;

/** Line height: roomy for reading sizes, tighter for headings so titles do not float in empty space. */
export const lineHeight = (size: number): number => Math.round(size * (size >= 20 ? 1.25 : 1.4));

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  /** Headings (owner decision 2026-12-21). */
  displayBold: 'Fraunces_700Bold',
  displaySemibold: 'Fraunces_600SemiBold',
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
