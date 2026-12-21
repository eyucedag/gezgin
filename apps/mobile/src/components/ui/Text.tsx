import { Children, type ReactNode } from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { EMOJI_FONT_FAMILY, splitEmoji } from '../../lib/emoji';
import { useTheme } from '../../theme';

const emojiStyle = { fontFamily: EMOJI_FONT_FAMILY };

/** Draws emoji runs in the platform emoji font so they keep their colours in light and dark mode. */
export function withColorEmoji(children: ReactNode): ReactNode {
  const out: ReactNode[] = [];
  let changed = false;
  Children.forEach(children, (child) => {
    if (typeof child !== 'string') {
      out.push(child);
      return;
    }
    const parts = splitEmoji(child);
    if (parts.length === 1 && !parts[0]?.emoji) {
      out.push(child);
      return;
    }
    changed = true;
    for (const p of parts) {
      out.push(p.emoji ? <RNText key={`e${out.length}`} style={emojiStyle}>{p.text}</RNText> : p.text);
    }
  });
  return changed ? out : children;
}


export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'caption' | 'label';
export type TextTone = 'primary' | 'secondary' | 'danger' | 'success' | 'onPrimary' | 'brand';

export interface TextProps extends RNTextProps {
  variant?: TextVariant;
  tone?: TextTone;
  align?: TextStyle['textAlign'];
}

export function Text({ variant = 'body', tone = 'primary', align, style, children, ...rest }: TextProps) {
  const t = useTheme();
  const v: Record<TextVariant, TextStyle> = {
    // Headings use the serif (owner decision 2026-12-21); body, labels and captions stay Inter.
    display: { fontSize: t.headingSize.display, fontFamily: t.fontFamily.displayBold, lineHeight: t.lineHeight(t.headingSize.display), letterSpacing: -0.3 },
    title: { fontSize: t.headingSize.title, fontFamily: t.fontFamily.displayBold, lineHeight: t.lineHeight(t.headingSize.title), letterSpacing: -0.2 },
    heading: { fontSize: t.headingSize.heading, fontFamily: t.fontFamily.displaySemibold, lineHeight: t.lineHeight(t.headingSize.heading), letterSpacing: -0.1 },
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
    >
      {withColorEmoji(children)}
    </RNText>
  );
}
