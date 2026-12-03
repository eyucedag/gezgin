import type { ReactNode } from "react";
import { useId, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useTheme } from "../../theme";
import { Text } from "./Text";

/**
 * Coloured band under the (green) header: title, a one-line summary and optional actions. Continues the header
 * colour into a teal gradient so a page starts with colour instead of a blank area.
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
  const id = `hero${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  // The gradient is drawn at the band's measured size: a percentage-sized absolute Svg kept its first size on iOS
  // and left the band short (seen on device, 2026-12-03).
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const end = t.scheme === "dark" ? "#1D3A3C" : "#2F6F74";
  return (
    <View
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSize((s) =>
          s && Math.abs(s.w - w) < 0.5 && Math.abs(s.h - h) < 0.5
            ? s
            : { w, h },
        );
      }}
      style={{
        paddingHorizontal: t.spacing.md,
        paddingTop: t.spacing.sm,
        paddingBottom: t.spacing.md,
        gap: t.spacing.xxs,
        overflow: "hidden",
        backgroundColor: t.colors.header,
      }}
    >
      {size ? (
        <Svg
          key={`${size.w}x${size.h}`}
          width={size.w}
          height={size.h}
          style={StyleSheet.absoluteFill}
          preserveAspectRatio="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={t.colors.header} />
              <Stop offset="1" stopColor={end} />
            </LinearGradient>
          </Defs>
          <Rect width={size.w} height={size.h} fill={`url(#${id})`} />
        </Svg>
      ) : null}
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
