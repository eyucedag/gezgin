import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, Text } from '../../components/ui';
import { useTheme } from '../../theme';

/** Shown to the receiver of a message request: accept, or decline (after a confirmation). */
export function RequestBanner({ name, busy, onAccept, onDecline }: { name: string; busy: boolean; onAccept: () => void; onDecline: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <View style={{ gap: t.spacing.xs, paddingVertical: t.spacing.sm }}>
      <Text tone="secondary">{tr('chat.requestBanner', { name })}</Text>
      <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
        <View style={{ flex: 1 }}>
          <Button label={tr('chat.accept')} loading={busy} onPress={() => onAccept()} />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            label={tr('chat.decline')}
            variant="secondary"
            disabled={busy}
            onPress={() =>
              Alert.alert(tr('chat.declineConfirm'), undefined, [
                { text: tr('common.cancel'), style: 'cancel' },
                {
                  text: tr('chat.decline'),
                  style: 'destructive',
                  onPress: onDecline,
                },
              ])
            }
          />
        </View>
      </View>
    </View>
  );
}
