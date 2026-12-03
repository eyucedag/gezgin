import type { LucideIcon } from 'lucide-react-native';
import { LogIn } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, EmptyState, Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { useAuthStore } from './authStore';

/**
 * Shown to guests where an account is needed. "Giriş yap / Kayıt ol" ends guest mode; the root guard then
 * shows the welcome screen (no manual navigation).
 */
export function GuestPrompt({ icon = LogIn, compact = false, onClose }: { icon?: LucideIcon; compact?: boolean; onClose?: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const setGuest = useAuthStore((s) => s.setGuest);
  if (compact)
    return (
      <View style={{ gap: t.spacing.xs, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.primarySoft }}>
        <Text tone="secondary">{tr('guest.body')}</Text>
        <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
          <Button label={tr('guest.signIn')} fullWidth={false} onPress={() => setGuest(false)} />
          {onClose ? <Button label={tr('common.close')} variant="ghost" fullWidth={false} onPress={onClose} /> : null}
        </View>
      </View>
    );
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <EmptyState icon={icon} title={tr('guest.title')} body={tr('guest.body')} />
      <View style={{ padding: t.spacing.lg, alignItems: 'center' }}>
        <Button label={tr('guest.signIn')} fullWidth={false} onPress={() => setGuest(false)} />
      </View>
    </View>
  );
}
