import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { PUSH_CARD_DISMISSED_KEY, enablePush } from './push';
import { usePushPermission, useRefreshPushPermission } from './usePush';

/** One-time card on the Messages tab asking to turn phone notifications on (only while not yet decided). */
export function PushCard() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const qc = useQueryClient();
  const permission = usePushPermission();
  const refresh = useRefreshPushPermission();
  const dismissed = useQuery({
    queryKey: ['push', 'card-dismissed'],
    queryFn: async () => (await AsyncStorage.getItem(PUSH_CARD_DISMISSED_KEY).catch(() => null)) === '1',
  });
  const [busy, setBusy] = useState(false);
  if (permission.data !== 'undetermined' || dismissed.data !== false) return null;

  const dismiss = async () => {
    await AsyncStorage.setItem(PUSH_CARD_DISMISSED_KEY, '1').catch(() => undefined);
    qc.setQueryData(['push', 'card-dismissed'], true);
  };
  const enable = async () => {
    setBusy(true);
    try {
      await enablePush();
    } catch {
      // Settings shows the details; the card simply goes away.
    } finally {
      setBusy(false);
      await dismiss();
      void refresh();
    }
  };

  return (
    <View style={{ gap: t.spacing.sm, padding: t.spacing.md, borderRadius: t.radius.card, borderWidth: 1, borderColor: t.colors.border, backgroundColor: t.colors.surface }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
        <BellRing size={20} color={t.colors.primary} />
        <Text variant="bodyStrong">{tr('chat.pushCardTitle')}</Text>
      </View>
      <Text tone="secondary">{tr('chat.pushCardBody')}</Text>
      <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
        <Button label={tr('chat.pushCardEnable')} fullWidth={false} loading={busy} onPress={() => void enable()} />
        <Button label={tr('chat.pushCardLater')} variant="ghost" fullWidth={false} disabled={busy} onPress={() => void dismiss()} />
      </View>
    </View>
  );
}
