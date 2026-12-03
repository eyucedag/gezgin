import type { ViewStyle } from 'react-native';

/** Soft elevation for cards (stronger in dark mode, where light shadows are invisible). */
export const cardShadow = (scheme: 'light' | 'dark'): ViewStyle => ({
  shadowColor: '#000000',
  shadowOpacity: scheme === 'dark' ? 0.35 : 0.08,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
});

/** Stable colour pick for a string (each empty screen / kind gets its own tint). */
export const tintIndex = (key: string, count: number) => {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return Math.abs(h) % count;
};
