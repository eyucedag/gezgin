import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../theme';

// Contour lines: nested wavy rings around a few "summits" (fixed shapes, computed once).
function rings(cx: number, cy: number, count: number, step: number, seed: number) {
  const out: string[] = [];
  for (let r = 1; r <= count; r++) {
    const pts: string[] = [];
    for (let a = 0; a <= 36; a++) {
      const th = (a / 36) * Math.PI * 2;
      const wobble = 1 + 0.12 * Math.sin(th * 3 + seed + r * 0.7) + 0.06 * Math.sin(th * 5 + seed * 2);
      const rad = r * step * wobble;
      pts.push(`${(cx + Math.cos(th) * rad * 1.35).toFixed(1)} ${(cy + Math.sin(th) * rad).toFixed(1)}`);
    }
    out.push(`M${pts.join(' L')} Z`);
  }
  return out.join(' ');
}
const TOPO = [rings(70, 120, 7, 16, 1), rings(330, 420, 9, 18, 2.4), rings(60, 700, 6, 20, 4.1), rings(360, 860, 8, 16, 5.3)].join(' ');

/** Faint topographic contour lines behind a page (decorative, ignores touches). */
export function Topo() {
  const t = useTheme();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 400 1000" preserveAspectRatio="xMidYMin slice">
        <Path d={TOPO} stroke={t.colors.primary} strokeWidth={1} fill="none" opacity={t.scheme === 'dark' ? 0.1 : 0.07} />
      </Svg>
    </View>
  );
}
