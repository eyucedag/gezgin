import { useTheme } from '../../theme';

/**
 * Shared native-stack options. The header is opaque everywhere: on iOS 26 (Liquid Glass) it is translucent by
 * default and content (lists, filter chips) slid under the title. An explicit background turns that default off.
 */
export function useStackScreenOptions() {
  const t = useTheme();
  return {
    headerTitleStyle: { fontFamily: t.fontFamily.semibold },
    headerBackButtonDisplayMode: 'minimal' as const,
    headerTransparent: false,
    headerStyle: { backgroundColor: t.colors.background },
    headerTintColor: t.colors.textPrimary,
    contentStyle: { backgroundColor: t.colors.background },
  };
}
