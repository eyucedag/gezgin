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
  return (
    <View
      style={{
        paddingHorizontal: t.spacing.md,
        paddingTop: t.spacing.sm,
        paddingBottom: t.spacing.md,
        gap: t.spacing.xxs,
        backgroundColor: t.colors.header,
      }}
    >
      <Text
        variant="title"
        style={{ color: t.colors.onHeader }}
        accessibilityRole="header"
      >
        {title}
      </Text>
      {subtitle ? (
        <Text variant="caption" style={{ color: t.colors.onHeaderMuted }}>
          {subtitle}
        </Text>
      ) : null}
      {children ? (
        <View style={{ marginTop: t.spacing.xs }}>{children}</View>
      ) : null}
    </View>
  );
}
