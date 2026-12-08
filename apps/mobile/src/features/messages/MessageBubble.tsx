import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Text } from '../../components/ui';
import { useTheme } from '../../theme';

export type BubbleState = 'sent' | 'sending' | 'failed';

/** One message. Mine on the right (brand colour), theirs on the left. Long-press on mine offers delete. */
export function MessageBubble({
  mine,
  body,
  deleted,
  time,
  state,
  footer,
  onLongPress,
  onRetry,
  attachment,
  sender,
}: {
  mine: boolean;
  body: string;
  deleted: boolean;
  time: string;
  state: BubbleState;
  footer?: string;
  onLongPress?: () => void;
  onRetry?: () => void;
  /** Photo or location shown above the (optional) text. */
  attachment?: ReactNode;
  /** Sender name above someone else's message in a group chat. */
  sender?: string | undefined;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const bg = deleted ? 'transparent' : mine ? t.colors.primary : t.colors.surface;
  return (
    <View style={{ alignItems: mine ? 'flex-end' : 'flex-start', marginVertical: 2 }}>
      <Pressable
        accessibilityRole={state === 'failed' ? 'button' : undefined}
        onLongPress={onLongPress}
        onPress={state === 'failed' ? onRetry : undefined}
        delayLongPress={350}
        style={{
          maxWidth: '82%',
          paddingHorizontal: t.spacing.sm,
          paddingVertical: t.spacing.xs,
          borderRadius: t.radius.card,
          borderBottomRightRadius: mine ? 4 : t.radius.card,
          borderBottomLeftRadius: mine ? t.radius.card : 4,
          backgroundColor: bg,
          borderWidth: mine && !deleted ? 0 : 1,
          borderColor: t.colors.border,
          opacity: state === 'sending' ? 0.7 : 1,
        }}
      >
        {deleted ? (
          <Text tone="secondary" style={{ fontStyle: 'italic' }}>
            {tr('chat.deleted')}
          </Text>
        ) : (
          <View style={{ gap: t.spacing.xxs }}>
            {sender ? (
              <Text variant="caption" style={{ color: t.colors.primary }}>
                {sender}
              </Text>
            ) : null}
            {attachment}
            {body ? <Text tone={mine ? 'onPrimary' : 'primary'}>{body}</Text> : null}
          </View>
        )}
        <Text variant="caption" tone={mine && !deleted ? 'onPrimary' : 'secondary'} align="right" style={{ fontSize: 11, lineHeight: 14, opacity: 0.85 }}>
          {time}
        </Text>
      </Pressable>
      {state === 'failed' ? (
        <Text variant="caption" tone="danger">
          {tr('chat.failed')}
        </Text>
      ) : state === 'sending' ? (
        <Text variant="caption" tone="secondary">
          {tr('chat.sending')}
        </Text>
      ) : footer ? (
        <Text variant="caption" tone="secondary">
          {footer}
        </Text>
      ) : null}
    </View>
  );
}
