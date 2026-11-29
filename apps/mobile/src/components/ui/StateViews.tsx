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
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl, gap: t.spacing.sm, backgroundColor: t.colors.background }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: t.colors.surfaceMuted,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: t.spacing.xs,
        }}
      >
        <Icon size={32} color={t.colors.primary} />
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

export function InlineMessage({ text, tone }: { text: string; tone: 'danger' | 'success' | 'secondary' }) {
  const t = useTheme();
  const border = tone === 'danger' ? t.colors.danger : tone === 'success' ? t.colors.success : t.colors.border;
  return (
    <View
      accessibilityRole={tone === 'danger' ? 'alert' : 'text'}
      accessibilityLiveRegion="polite"
      style={{ borderLeftWidth: 4, borderLeftColor: border, backgroundColor: t.colors.surface, padding: t.spacing.sm, borderRadius: 8 }}
    >
      <Text variant="caption" tone={tone === 'secondary' ? 'secondary' : tone}>
        {text}
      </Text>
    </View>
  );
}
