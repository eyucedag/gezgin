import { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../../theme';

// Scene colours per theme (decorative illustration only; not UI tokens).
const PALETTES = {
  light: {
    skyTop: '#BFD8EC', skyBottom: '#EEF3EC', sun: '#F2C14E', far: '#9DB3B0', snow: '#F7F9FA', mist: '#FFFFFF',
    mid: '#7FA58C', lakeTop: '#A9CBE0', lakeBottom: '#7FAFCB', near: '#4E7A5F', path: '#E9DCC4', tree: '#2F5A47', treeDark: '#244638',
  },
  dark: {
    skyTop: '#0F1A26', skyBottom: '#22303A', sun: '#E3B341', far: '#3A4A4C', snow: '#C9D3D6', mist: '#9FB0B8',
    mid: '#2E4A3D', lakeTop: '#2C4A5E', lakeBottom: '#1D3444', near: '#22382E', path: '#B99A7A', tree: '#5E8C72', treeDark: '#456E58',
  },
} as const;

/** Pine tree: tip at (x, y - h), trunk base on y. */
const pine = (x: number, y: number, h: number) =>
  `M${x} ${y - h} L${x - h * 0.32} ${y - h * 0.45} L${x - h * 0.18} ${y - h * 0.45} L${x - h * 0.4} ${y} L${x + h * 0.4} ${y} L${x + h * 0.18} ${y - h * 0.45} L${x + h * 0.32} ${y - h * 0.45} Z`;
const TREES_LIGHT = [pine(28, 128, 26), pine(48, 130, 20), pine(84, 129, 18), pine(334, 128, 18), pine(242, 112, 12)].join(' ');
const TREES_DARK = [pine(66, 126, 30), pine(316, 126, 24), pine(254, 111, 10)].join(' ');

/**
 * Decorative landscape: sky gradient, glowing sun, snowy far mountains, mist, a lake, rolling hills, pines and a
 * winding path. Hidden from screen readers.
 */
export function Landscape({ height = 150 }: { height?: number }) {
  const t = useTheme();
  const c = PALETTES[t.scheme];
  // Gradient ids must be unique per drawing.
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const sky = `sky${id}`;
  const glow = `glow${id}`;
  const lake = `lake${id}`;
  const mist = `mist${id}`;
  return (
    <Svg width="100%" height={height} viewBox="0 0 360 150" preserveAspectRatio="xMidYMax slice" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.skyTop} />
          <Stop offset="1" stopColor={c.skyBottom} />
        </LinearGradient>
        <RadialGradient id={glow}>
          <Stop offset="0" stopColor={c.sun} stopOpacity={0.55} />
          <Stop offset="1" stopColor={c.sun} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={lake} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.lakeTop} />
          <Stop offset="1" stopColor={c.lakeBottom} />
        </LinearGradient>
        <LinearGradient id={mist} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.mist} stopOpacity={0} />
          <Stop offset="0.6" stopColor={c.mist} stopOpacity={0.35} />
          <Stop offset="1" stopColor={c.mist} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width={360} height={150} rx={16} fill={`url(#${sky})`} />
      <Circle cx={276} cy={40} r={34} fill={`url(#${glow})`} />
      <Circle cx={276} cy={40} r={15} fill={c.sun} />
      <Path d="M0 104 L38 70 L62 84 L104 40 L132 62 L150 52 L196 92 L232 58 L262 76 L300 46 L336 78 L360 66 L360 150 L0 150 Z" fill={c.far} />
      <Path d="M104 40 L118 51 L111 50 L104 56 L97 50 L92 51 Z M300 46 L312 55 L306 54 L300 59 L294 54 L289 56 Z M38 70 L47 77 L41 77 L36 80 L31 77 Z" fill={c.snow} />
      <Rect x={0} y={74} width={360} height={36} fill={`url(#${mist})`} />
      <Path d="M0 112 C40 96 80 98 120 106 C160 114 200 92 250 96 C290 99 320 104 360 98 L360 150 L0 150 Z" fill={c.mid} />
      <Path d="M190 120 C210 114 260 114 290 120 C270 128 210 128 190 120 Z" fill={`url(#${lake})`} />
      <Path d="M0 132 C50 116 100 118 150 126 C200 134 250 122 300 124 C330 125 350 128 360 126 L360 150 L0 150 Z" fill={c.near} />
      <Path d="M120 150 C140 142 150 138 168 134 C182 131 190 128 200 124" stroke={c.path} strokeWidth={5} strokeLinecap="round" fill="none" />
      <Path d={TREES_LIGHT} fill={c.tree} />
      <Path d={TREES_DARK} fill={c.treeDark} />
    </Svg>
  );
}
