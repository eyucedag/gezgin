import { KeyboardOff } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InputAccessoryView, Keyboard, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';
import { Text } from './Text';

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
        alignItems: 'center',
        gap: t.spacing.xs,
        minHeight: t.minTouchTarget,
        paddingHorizontal: t.spacing.md,
        borderRadius: t.radius.button,
        backgroundColor: t.colors.surfaceRaised,
        borderWidth: 1,
        borderColor: t.colors.border,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <KeyboardOff size={18} color={t.colors.textPrimary} />
      <Text variant="label">{tr('common.hideKeyboard')}</Text>
    </Pressable>
  );
}

/** iOS: a bar above the keyboard of one text field (works inside modal sheets too). */
export function KeyboardAccessory({ nativeID }: { nativeID: string }) {
  const t = useTheme();
  if (Platform.OS !== 'ios') return null;
  return (
    <InputAccessoryView nativeID={nativeID} backgroundColor={t.colors.surface}>
      <View style={[styles.bar, { padding: t.spacing.xs, borderTopColor: t.colors.border }]}>
        <DismissButton />
      </View>
    </InputAccessoryView>
  );
}

/** Android: one floating button just above the open keyboard, mounted once at the root. */
export function AndroidKeyboardDismiss() {
  const t = useTheme();
  const [top, setTop] = useState<number | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => setTop(e.endCoordinates.screenY));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTop(null));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  if (Platform.OS !== 'android' || top === null) return null;
  return (
    <View pointerEvents="box-none" style={[styles.floating, { top: top - t.minTouchTarget - t.spacing.xs, right: t.spacing.md }]}>
      <DismissButton />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'flex-end', borderTopWidth: StyleSheet.hairlineWidth },
  floating: { position: 'absolute' },
});
