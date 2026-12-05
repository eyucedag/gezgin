import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../theme';

/**
 * Faint mountain line along the header's lower edge. The same for every colour theme: themes differ only in colour
 * (owner decision 2026-12-05, after trying a landscape per theme).
 */
export function HeaderSilhouette() {
  const t = useTheme();
  return (
    <Svg
      width="100%"
      height={18}
      viewBox="0 0 360 18"
      preserveAspectRatio="none"
      style={{ position: 'absolute', bottom: 0 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d="M0 18 L40 8 L70 14 L120 2 L170 12 L210 6 L260 14 L310 4 L360 12 L360 18 Z" fill={t.colors.onHeader} opacity={0.08} />
    </Svg>
  );
}

/** Header background with the mountain line; shared by the tab screens and pushed screens. */
export function HeaderBackground() {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.header, overflow: 'hidden' }}>
      <HeaderSilhouette />
    </View>
  );
}
