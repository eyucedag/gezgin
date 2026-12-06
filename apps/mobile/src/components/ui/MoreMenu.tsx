import { MoreHorizontal } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ActionSheetIOS, Alert, Platform, Pressable } from 'react-native';
import { useTheme } from '../../theme';

export interface MenuAction {
  label: string;
  destructive?: boolean;
  run: () => void;
}

/** "•••" header button that opens the screen's less frequent actions (edit, delete, block …). */
export function MoreMenu({ actions, title }: { actions: MenuAction[]; title?: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const open = () => {
    if (Platform.OS === 'ios') {
      const destructive = actions.findIndex((a) => a.destructive);
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...actions.map((a) => a.label), tr('common.cancel')], cancelButtonIndex: actions.length, ...(destructive >= 0 ? { destructiveButtonIndex: destructive } : {}) },
        (i) => actions[i]?.run(),
      );
    } else {
      Alert.alert(title ?? tr('common.more'), undefined, [
        ...actions.map((a) => ({ text: a.label, style: a.destructive ? ('destructive' as const) : ('default' as const), onPress: a.run })),
        { text: tr('common.cancel'), style: 'cancel' as const },
      ]);
    }
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title ?? tr('common.more')} onPress={open} hitSlop={8} style={{ padding: t.spacing.xs }}>
      <MoreHorizontal size={22} color={t.colors.onHeader} />
    </Pressable>
  );
}
