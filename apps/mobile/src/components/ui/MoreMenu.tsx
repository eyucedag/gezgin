import { MoreHorizontal } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';
import { useTheme } from '../../theme';
import { showActionMenu, type MenuAction } from './ActionMenu';

export type { MenuAction } from './ActionMenu';

/** "•••" header button that opens the screen's less frequent actions (edit, delete, block …). */
export function MoreMenu({ actions, title }: { actions: MenuAction[]; title?: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title ?? tr('common.more')}
      onPress={() => showActionMenu(actions, title, tr('common.cancel'))}
      hitSlop={8}
      style={{ padding: t.spacing.xs }}
    >
      <MoreHorizontal size={22} color={t.colors.onHeader} />
    </Pressable>
  );
}
