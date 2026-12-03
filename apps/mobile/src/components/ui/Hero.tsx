import type { ReactNode } from 'react';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../../theme';
import { Text } from './Text';

/**
 * Coloured band under the (green) header: title, a one-line summary and optional actions. Continues the header
 * colour into a teal gradient so a page starts with colour instead of a blank area.
 */
export function Hero({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  const t = useTheme();
  const id = `hero${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const end = t.scheme === 'dark' ? '#1D3A3C' : '#2F6F74';
  return (
    <View style={{ paddingHorizontal: t.spacing.md, paddingTop: t.spacing.sm, paddingBottom: t.spacing.md, gap: t.spacing.xxs, overflow: 'hidden' }}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} preserveAspectRatio="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={t.colors.header} />
            <Stop offset="1" stopColor={end} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      <Text variant="title" style={{ color: t.colors.onHeader }} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? (
        <Text variant="caption" style={{ color: t.colors.onHeaderMuted }}>
          {subtitle}
        </Text>
      ) : null}
      {children ? <View style={{ marginTop: t.spacing.xs }}>{children}</View> : null}
    </View>
  );
}
