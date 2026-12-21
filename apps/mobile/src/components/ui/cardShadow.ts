import type { ViewStyle } from 'react-native';

/**
 * Soft elevation for cards (stronger in dark mode, where light shadows are invisible), plus a 1 px neutral hairline
 * (rich look, owner decision 2026-12-21). A card can override `borderColor` with a theme colour.
 */
export const cardShadow = (scheme: 'light' | 'dark'): ViewStyle => ({
  shadowColor: '#000000',
  shadowOpacity: scheme === 'dark' ? 0.45 : 0.1,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 5,
  borderWidth: 1,
  borderColor: scheme === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)',
});

/** Buttons floating over the map (rail buttons, round map buttons). */
export const floatShadow: ViewStyle = {
  shadowColor: '#000000',
  shadowOpacity: 0.18,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 5,
};

/** Cards and sheets lying over the map (place card, map POI card). */
export const sheetShadow: ViewStyle = {
  shadowColor: '#000000',
  shadowOpacity: 0.2,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: -2 },
  elevation: 12,
};

/** Cards floating over the map (place-less cards: search pin, base-map POI, emergency point). */
export const floatCardShadow: ViewStyle = {
  shadowColor: '#000000',
  shadowOpacity: 0.2,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 8 },
  elevation: 10,
};

/** Stable colour pick for a string (each empty screen / kind gets its own tint). */
export const tintIndex = (key: string, count: number) => {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return Math.abs(h) % count;
};
