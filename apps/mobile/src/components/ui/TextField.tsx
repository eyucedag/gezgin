import { Eye, EyeOff } from 'lucide-react-native';
import { useContext, useId, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../theme';
import { KeyboardAccessory } from './KeyboardDismiss';
import { ScrollToInputContext } from './Screen';
import { Text } from './Text';

export interface TextFieldProps extends TextInputProps {
  label: string;
  /** i18n key or already-translated text */
  error?: string | undefined;
  hint?: string | undefined;
  status?: string | undefined;
  secureToggle?: boolean;
}

export function TextField({
  label,
  error,
  hint,
  status,
  secureToggle = false,
  secureTextEntry,
  multiline,
  style,
  value,
  onFocus,
  ...rest
}: TextFieldProps) {
  const scrollToInput = useContext(ScrollToInputContext);
  const boxRef = useRef<ComponentRef<typeof View>>(null);
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [hidden, setHidden] = useState(secureTextEntry ?? secureToggle);
  const accessoryId = `kb-${useId()}`;
  const describe = error ? tr(error) : (status ?? hint);
  return (
    <View ref={boxRef} style={{ gap: t.spacing.xxs }}>
      <Text variant="label" tone="secondary">
        {label}
      </Text>
      <View
        style={[
          styles.box,
          {
            borderRadius: t.radius.button,
            borderColor: error ? t.colors.danger : t.colors.border,
            backgroundColor: t.colors.surface,
            minHeight: multiline ? 88 : 48,
          },
        ]}
      >
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={describe}
          placeholderTextColor={t.colors.textSecondary}
          secureTextEntry={hidden}
          multiline={multiline}
          maxFontSizeMultiplier={2}
          inputAccessoryViewID={accessoryId}
          onFocus={(e) => {
            onFocus?.(e);
            scrollToInput?.(boxRef.current);
          }}
          style={[
            styles.input,
            {
              color: t.colors.textPrimary,
              fontFamily: t.fontFamily.regular,
              fontSize: t.fontSize.md,
              paddingHorizontal: t.spacing.md,
              // Single line: no vertical padding so the text is never clipped (the box is 48 high);
              // multi-line: padding inside the growing box.
              paddingVertical: multiline ? t.spacing.sm : 0,
              minHeight: multiline ? 88 : 46,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            style,
          ]}
          {...rest}
          // Standard controlled value (rendering the text as children was unreliable on some iOS versions).
          value={value}
        />
        {secureToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? tr('common.showPassword') : tr('common.hidePassword')}
            onPress={() => setHidden((h) => !h)}
            hitSlop={8}
            style={[styles.toggle, { width: t.minTouchTarget }]}
          >
            {hidden ? <Eye color={t.colors.textSecondary} size={20} /> : <EyeOff color={t.colors.textSecondary} size={20} />}
          </Pressable>
        ) : null}
      </View>
      <KeyboardAccessory nativeID={accessoryId} />
      {describe ? (
        <Text variant="caption" tone={error ? 'danger' : 'secondary'} accessibilityLiveRegion={error ? 'polite' : 'none'}>
          {describe}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'stretch', borderWidth: 1 },
  input: { flex: 1 },
  toggle: { alignItems: 'center', justifyContent: 'center' },
});
