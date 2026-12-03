import { Plus, SendHorizontal } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { useTheme } from '../../theme';
import { MESSAGE_MAX } from './api';

/** Bottom bar of a chat: growing text box and a send button. */
export function ChatInput({
  value,
  onChange,
  onSend,
  onAttach,
  busy,
  attachBusy = false,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onAttach: () => void;
  busy: boolean;
  /** Something is being attached (e.g. the location is being read): the + shows a spinner. */
  attachBusy?: boolean;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const canSend = value.trim().length > 0 && !busy;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: t.spacing.xs,
        paddingHorizontal: t.spacing.sm,
        paddingVertical: t.spacing.xs,
        borderTopWidth: 1,
        borderTopColor: t.colors.border,
        backgroundColor: t.colors.background,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('chat.attach')}
        onPress={onAttach}
        disabled={attachBusy}
        accessibilityState={{ disabled: attachBusy, busy: attachBusy }}
        hitSlop={4}
        style={({ pressed }) => ({ width: t.minTouchTarget, height: t.minTouchTarget, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
      >
        {attachBusy ? <ActivityIndicator color={t.colors.primary} /> : <Plus size={24} color={t.colors.primary} />}
      </Pressable>
      <TextInput
        accessibilityLabel={tr('chat.sendLabel')}
        placeholder={tr('chat.placeholder')}
        placeholderTextColor={t.colors.textSecondary}
        value={value}
        onChangeText={onChange}
        multiline
        maxLength={MESSAGE_MAX}
        maxFontSizeMultiplier={2}
        style={{
          flex: 1,
          minHeight: t.minTouchTarget,
          maxHeight: 140,
          paddingHorizontal: t.spacing.md,
          paddingTop: 10,
          paddingBottom: 10,
          borderRadius: 22,
          borderWidth: 1,
          borderColor: t.colors.border,
          backgroundColor: t.colors.surface,
          color: t.colors.textPrimary,
          fontFamily: t.fontFamily.regular,
          fontSize: t.fontSize.md,
        }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('chat.send')}
        accessibilityState={{ disabled: !canSend, busy }}
        disabled={!canSend}
        onPress={onSend}
        style={({ pressed }) => ({
          width: t.minTouchTarget,
          height: t.minTouchTarget,
          borderRadius: t.minTouchTarget / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: canSend ? t.colors.primary : t.colors.surfaceMuted,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        {busy ? <ActivityIndicator color={t.colors.textOnPrimary} /> : <SendHorizontal size={20} color={canSend ? t.colors.textOnPrimary : t.colors.textSecondary} />}
      </Pressable>
    </View>
  );
}
