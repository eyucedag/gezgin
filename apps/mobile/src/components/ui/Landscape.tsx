import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../../theme';

/** Decorative landscape (sun, mountains, trees, a winding path) in theme colours. Hidden from screen readers. */
export function Landscape({ height = 140 }: { height?: number }) {
  const t = useTheme();
  const [green, blue, terra, amber] = t.colors.tints;
  return (
    <Svg width="100%" height={height} viewBox="0 0 360 140" preserveAspectRatio="xMidYMax slice" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={0} y={0} width={360} height={140} rx={16} fill={blue?.bg} />
      <Circle cx={290} cy={38} r={20} fill={amber?.fg} opacity={0.85} />
      <Path d="M0 120 L60 60 L100 92 L160 36 L220 100 L270 66 L360 112 L360 140 L0 140 Z" fill={green?.fg} opacity={0.35} />
      <Path d="M0 140 L0 110 L70 86 L130 108 L200 80 L280 106 L360 92 L360 140 Z" fill={green?.fg} opacity={0.6} />
      <Path d="M150 140 C170 124 150 116 182 106 C206 98 196 92 214 86" stroke={terra?.bg} strokeWidth={5} fill="none" strokeLinecap="round" />
      <Path d="M40 104 L48 84 L56 104 Z M60 108 L69 86 L78 108 Z M300 100 L308 80 L316 100 Z" fill={green?.fg} />
    </Svg>
  );
}
