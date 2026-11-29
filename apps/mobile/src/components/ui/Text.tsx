import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { useTheme } from '../../theme';

export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'caption' | 'label';
export type TextTone = 'primary' | 'secondary' | 'danger' | 'success' | 'onPrimary' | 'brand';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  tone?: TextTone;
  align?: TextStyle['textAlign'];
}

export function Text({ variant = 'body', tone = 'primary', align, style, ...rest }: TextProps) {
  const t = useTheme();
  const v: Record<TextVariant, TextStyle> = {
    display: { fontSize: t.fontSize.xxl, fontFamily: t.fontFamily.bold, lineHeight: t.lineHeight(t.fontSize.xxl) },
    title: { fontSize: t.fontSize.xl, fontFamily: t.fontFamily.semibold, lineHeight: t.lineHeight(t.fontSize.xl) },
    heading: { fontSize: t.fontSize.lg, fontFamily: t.fontFamily.semibold, lineHeight: t.lineHeight(t.fontSize.lg) },
    body: { fontSize: t.fontSize.md, fontFamily: t.fontFamily.regular, lineHeight: t.lineHeight(t.fontSize.md) },
    bodyStrong: { fontSize: t.fontSize.md, fontFamily: t.fontFamily.semibold, lineHeight: t.lineHeight(t.fontSize.md) },
    caption: { fontSize: t.fontSize.sm, fontFamily: t.fontFamily.regular, lineHeight: t.lineHeight(t.fontSize.sm) },
    label: { fontSize: t.fontSize.sm, fontFamily: t.fontFamily.medium, lineHeight: t.lineHeight(t.fontSize.sm) },
  };
  const tones: Record<TextTone, string> = {
    primary: t.colors.textPrimary,
    secondary: t.colors.textSecondary,
    danger: t.colors.danger,
    success: t.colors.success,
    onPrimary: t.colors.textOnPrimary,
    brand: t.colors.primary,
  };
  return (
    <RNText
      maxFontSizeMultiplier={2}
      style={[v[variant], { color: tones[tone] }, align ? { textAlign: align } : null, style]}
      {...rest}
    />
  );
}
