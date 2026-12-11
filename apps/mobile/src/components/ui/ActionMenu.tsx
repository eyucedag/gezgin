import { useTranslation } from 'react-i18next';
import { ActionSheetIOS, Modal, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { useTheme } from '../../theme';
import { Text } from './Text';

export interface MenuAction {
  label: string;
  run: () => void;
  destructive?: boolean;
}

interface MenuState {
  menu: { title?: string | undefined; actions: MenuAction[] } | null;
  set: (menu: MenuState['menu']) => void;
}
const useMenu = create<MenuState>()((set) => ({ menu: null, set: (menu) => set({ menu }) }));

/**
 * Opens a list of actions: the native action sheet on iOS, a bottom sheet on Android (Android's alert shows at most
 * three buttons and cannot always be dismissed). Closes with Cancel, the back button or a tap outside.
 */
export function showActionMenu(actions: MenuAction[], title: string | undefined, cancelLabel: string) {
  if (Platform.OS === 'ios') {
    const destructive = actions.findIndex((a) => a.destructive);
    ActionSheetIOS.showActionSheetWithOptions(
      { options: [...actions.map((a) => a.label), cancelLabel], cancelButtonIndex: actions.length, ...(destructive >= 0 ? { destructiveButtonIndex: destructive } : {}), ...(title ? { title } : {}) },
      (i) => actions[i]?.run(),
    );
    return;
  }
  useMenu.getState().set({ title, actions });
}

/** Mounted once at the root; draws the Android bottom sheet. */
export function ActionMenuHost() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const insets = useSafeAreaInsets();
  const menu = useMenu((s) => s.menu);
  const close = () => useMenu.getState().set(null);
  return (
    <Modal visible={menu !== null} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('common.cancel')} onPress={close} style={{ flex: 1, backgroundColor: t.colors.scrim, justifyContent: 'flex-end' }}>
        <Pressable
          accessible={false}
          onPress={() => undefined}
          style={{ backgroundColor: t.colors.surface, borderTopLeftRadius: t.radius.card, borderTopRightRadius: t.radius.card, paddingTop: t.spacing.sm, paddingBottom: insets.bottom + t.spacing.sm }}
        >
          {menu?.title ? (
            <Text variant="caption" tone="secondary" align="center" style={{ paddingBottom: t.spacing.xs }}>
              {menu.title}
            </Text>
          ) : null}
          {menu?.actions.map((a) => (
            <Pressable
              key={a.label}
              accessibilityRole="button"
              onPress={() => {
                close();
                a.run();
              }}
              style={({ pressed }) => ({ minHeight: 52, justifyContent: 'center', paddingHorizontal: t.spacing.lg, backgroundColor: pressed ? t.colors.surfaceMuted : 'transparent' })}
            >
              <Text style={a.destructive ? { color: t.colors.danger } : undefined}>{a.label}</Text>
            </Pressable>
          ))}
          <View style={{ height: 1, backgroundColor: t.colors.border, marginVertical: t.spacing.xs }} />
          <Pressable
            accessibilityRole="button"
            onPress={close}
            style={({ pressed }) => ({ minHeight: 52, justifyContent: 'center', paddingHorizontal: t.spacing.lg, backgroundColor: pressed ? t.colors.surfaceMuted : 'transparent' })}
          >
            <Text variant="bodyStrong">{tr('common.cancel')}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
