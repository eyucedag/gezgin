import { useId } from 'react';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

export interface GradientFillProps {
  from: string;
  to: string;
  /** `diagonal` runs top-left to bottom-right (header band), `vertical` top to bottom (buttons, tab bar), `horizontal` left to right (card strip). */
  direction?: 'diagonal' | 'vertical' | 'horizontal';
  /** Rounded corners of the filled area (buttons, card strips). */
  cornerRadius?: number;
}

const POINTS = {
  diagonal: { x1: '0', y1: '0', x2: '1', y2: '1' },
  vertical: { x1: '0', y1: '0', x2: '0', y2: '1' },
  horizontal: { x1: '0', y1: '0', x2: '1', y2: '0' },
} as const;

/** Two-colour gradient that fills its parent (drawn with react-native-svg; no extra dependency). Decorative only. */
export function GradientFill({ from, to, direction = 'vertical', cornerRadius = 0 }: GradientFillProps) {
  const id = `g${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const p = POINTS[direction];
  return (
    <Svg
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Defs>
        <LinearGradient id={id} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2}>
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" rx={cornerRadius} ry={cornerRadius} fill={`url(#${id})`} />
    </Svg>
  );
}
