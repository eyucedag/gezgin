import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import { useTheme } from '../../theme';
import { GradientFill } from './GradientFill';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({ label, variant = 'primary', loading = false, disabled, fullWidth = true, ...rest }: ButtonProps) {
  const t = useTheme();
  const isDisabled = disabled === true || loading;
  const bg: Record<ButtonVariant, string> = {
    primary: t.colors.primary,
    secondary: t.colors.primarySoft,
    ghost: 'transparent',
    danger: t.colors.surface,
  };
  const fg: Record<ButtonVariant, string> = {
    primary: t.colors.textOnPrimary,
    secondary: t.colors.primary,
    ghost: t.colors.primary,
    danger: t.colors.danger,
  };
  const border = variant === 'secondary' ? t.colors.ring : variant === 'danger' ? t.colors.danger : 'transparent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: t.minTouchTarget + 4,
          borderRadius: t.radius.button,
          backgroundColor: bg[variant],
          borderColor: border,
          paddingHorizontal: t.spacing.lg,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          transform: [{ scale: pressed && !isDisabled ? 0.98 : 1 }],
          ...(variant === 'primary' && !isDisabled ? primaryShadow(t.colors.primary) : null),
        },
      ]}
      {...rest}
    >
      {variant === 'primary' ? (
        // Clipped layer (the shadow stays on the button itself, so it is not cut off on iOS).
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: t.radius.button, overflow: 'hidden' }]}>
          <GradientFill from={t.colors.primaryLight} to={t.colors.primary} />
          <View style={styles.highlight} />
        </View>
      ) : null}
      <View style={styles.row}>
        {loading ? <ActivityIndicator color={fg[variant]} style={{ marginRight: t.spacing.xs }} /> : null}
        <Text variant="bodyStrong" style={{ color: fg[variant] }}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** Soft glow in the theme colour under the main button. */
const primaryShadow = (color: string) => ({
  shadowColor: color,
  shadowOpacity: 0.33,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
});

const styles = StyleSheet.create({
  base: { justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  // Thin light line along the top edge of the primary button.
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,0.28)' },
});
