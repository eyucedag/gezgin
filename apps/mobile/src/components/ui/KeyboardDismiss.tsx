import { ChevronDown, Keyboard as KeyboardIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';

function DismissButton() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('common.hideKeyboard')}
      onPress={() => Keyboard.dismiss()}
      hitSlop={6}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 2,
        paddingHorizontal: t.spacing.xs,
        height: 36,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: t.radius.button,
        backgroundColor: t.colors.surfaceRaised,
        borderWidth: 1,
        borderColor: t.colors.border,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <KeyboardIcon size={16} color={t.colors.textSecondary} />
      <ChevronDown size={20} color={t.colors.textPrimary} />
    </Pressable>
  );
}

/**
 * One floating "hide keyboard" button just above the open keyboard, mounted once at the root (iOS and Android).
 * iOS used to attach an InputAccessoryView to every field; on device it was drawn inside the layout and covered
 * the chat input (2026-12-03), so both platforms now use this.
 */
export function KeyboardDismissButton() {
  const t = useTheme();
  const [top, setTop] = useState<number | null>(null);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setTop(e.endCoordinates.screenY));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setTop(null));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  if (top === null) return null;
  return (
    <View pointerEvents="box-none" style={[styles.floating, { top: top - 36 - t.spacing.xs, right: t.spacing.md }]}>
      <DismissButton />
    </View>
  );
}

const styles = StyleSheet.create({
  floating: { position: 'absolute' },
});
