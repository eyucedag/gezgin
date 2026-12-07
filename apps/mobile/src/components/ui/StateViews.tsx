import { Mountain, Sun } from 'lucide-react-native';
import { tintIndex } from './cardShadow';
import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme';
import { Button } from './Button';
import { Text } from './Text';

export function LoadingState({ label }: { label?: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? tr('common.loading')}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: t.spacing.sm, backgroundColor: t.colors.background }}
    >
      <ActivityIndicator color={t.colors.primary} size="large" />
      {label ? <Text tone="secondary">{label}</Text> : null}
    </View>
  );
}

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  body: string;
}

export function EmptyState({ icon: Icon, title, body }: EmptyStateProps) {
  const t = useTheme();
  const tints = t.colors.tints;
  const main = tints[tintIndex(title, tints.length)] ?? tints[0];
  const sun = tints[3] ?? main;
  const hill = tints[0] ?? main;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.spacing.lg, gap: t.spacing.xs, backgroundColor: t.colors.background }}>
      {/* A small scene: the topic icon in a big circle, a sun and a hill around it (decorative). */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 132, height: 104, marginBottom: t.spacing.xs }}>
        <View style={{ position: 'absolute', right: 6, top: 0, width: 36, height: 36, borderRadius: 18, backgroundColor: sun?.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Sun size={18} color={sun?.fg} />
        </View>
        <View style={{ position: 'absolute', left: 0, bottom: 2, width: 40, height: 40, borderRadius: 20, backgroundColor: hill?.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Mountain size={20} color={hill?.fg} />
        </View>
        <View style={{ position: 'absolute', left: 28, top: 12, width: 80, height: 80, borderRadius: 40, backgroundColor: main?.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={36} color={main?.fg} />
        </View>
      </View>
      <Text variant="heading" align="center" accessibilityRole="header">
        {title}
      </Text>
      <Text tone="secondary" align="center">
        {body}
      </Text>
    </View>
  );
}

export function ErrorState({ messageKey, onRetry }: { messageKey: string; onRetry?: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl, gap: t.spacing.md, backgroundColor: t.colors.background }}>
      <Text tone="danger" align="center" accessibilityRole="alert">
        {tr(messageKey)}
      </Text>
      {onRetry ? <Button label={tr('common.retry')} variant="secondary" fullWidth={false} onPress={onRetry} /> : null}
    </View>
  );
}

export function InlineMessage({ text, tone, singleLine = false }: { text: string; tone: 'danger' | 'success' | 'secondary'; singleLine?: boolean }) {
  const t = useTheme();
  const border = tone === 'danger' ? t.colors.danger : tone === 'success' ? t.colors.success : t.colors.border;
  return (
    <View
      accessibilityRole={tone === 'danger' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
      style={{ borderLeftWidth: 4, borderLeftColor: border, backgroundColor: t.colors.surface, padding: t.spacing.sm, borderRadius: t.radius.button }}
    >
      <Text variant="caption" tone={tone === 'secondary' ? 'secondary' : tone} numberOfLines={singleLine ? 1 : undefined} adjustsFontSizeToFit={singleLine}>
        {text}
      </Text>
    </View>
  );
}
