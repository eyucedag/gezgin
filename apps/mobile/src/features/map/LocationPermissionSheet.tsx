import { MapPin } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Text } from '../../components/ui';
import { useTheme } from '../../theme';

/** Shown before the system permission prompt so the user knows why and how location is used. */
export function LocationPermissionSheet({ visible, onAllow, onClose }: { visible: boolean; onAllow: () => void; onClose: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('common.close')} style={{ flex: 1, backgroundColor: t.colors.scrim }} onPress={onClose} />
      <View
        accessibilityViewIsModal
        style={{
          backgroundColor: t.colors.surface,
          borderTopLeftRadius: t.radius.sheet,
          borderTopRightRadius: t.radius.sheet,
          padding: t.spacing.lg,
          paddingBottom: t.spacing.lg + insets.bottom,
          gap: t.spacing.md,
        }}
      >
        <MapPin size={32} color={t.colors.primary} />
        <Text variant="title" accessibilityRole="header">
          {tr('map.permission.title')}
        </Text>
        <Text tone="secondary">{tr('map.permission.body')}</Text>
        <Button label={tr('map.permission.allow')} onPress={onAllow} />
        <Button label={tr('map.permission.notNow')} variant="ghost" onPress={onClose} />
      </View>
    </Modal>
  );
}
