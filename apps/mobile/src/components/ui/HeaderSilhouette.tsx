import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../theme';

/**
 * Two faint mountain ridges along the header's lower edge (the back one fainter). The same for every colour theme:
 * themes differ only in colour (owner decision 2026-12-05); the second ridge is part of the rich look (2026-12-21).
 */
export function HeaderSilhouette() {
  const t = useTheme();
  return (
    <Svg
      width="100%"
      height={26}
      viewBox="0 0 360 26"
      preserveAspectRatio="none"
      style={{ position: 'absolute', bottom: 0 }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d="M0 26 L0 12 L40 4 L70 10 L120 0 L170 9 L210 3 L260 10 L310 2 L360 8 L360 26 Z" fill={t.colors.onHeader} opacity={0.07} />
      <Path d="M0 26 L0 19 L35 12 L90 18 L150 8 L210 18 L265 10 L320 17 L360 12 L360 26 Z" fill={t.colors.onHeader} opacity={0.12} />
    </Svg>
  );
}

/** Header background: flat theme colour with the mountain ridges; shared by the tab screens and pushed screens. */
export function HeaderBackground() {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.header, overflow: 'hidden' }}>
      <HeaderSilhouette />
    </View>
  );
}
