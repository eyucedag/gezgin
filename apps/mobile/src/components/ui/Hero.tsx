import type { ReactNode } from "react";
import { View } from "react-native";
import { useTheme } from "../../theme";
import { Text } from "./Text";

/**
 * Coloured band under the (green) header: title, a one-line summary and optional actions. Same solid header colour
 * as the header and tab bar (an earlier teal gradient made these pages look different; owner feedback 2026-12-04).
 */
export function Hero({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  const t = useTheme();
  // Compact band: one line (title · subtitle) so the content starts near the top.
  return (
    <View
      style={{
        paddingHorizontal: t.spacing.md,
        paddingTop: t.spacing.xxs,
        paddingBottom: t.spacing.sm,
        gap: t.spacing.xs,
        backgroundColor: t.colors.header,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: t.spacing.xs, flexWrap: 'wrap' }}>
        <Text variant="bodyStrong" style={{ color: t.colors.onHeader }} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" style={{ color: t.colors.onHeaderMuted, flexShrink: 1 }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}
