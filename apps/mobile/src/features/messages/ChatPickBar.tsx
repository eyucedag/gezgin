import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { Crosshair } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Button, InlineMessage, Text } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useSendLocation } from './api';
import { useChatLocationPick, type ChatPickTarget } from './pickStore';

/** Map overlay while a chat waits for a location: crosshair + "send this location" / back to the chat. */
export function ChatPickBar({ target, getCenter, bottom }: { target: ChatPickTarget; getCenter: () => [number, number]; bottom: number }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const clear = useChatLocationPick((s) => s.clear);
  const send = useSendLocation();
  const [error, setError] = useState<string | null>(null);
  const backToChat = (conversationId: string | undefined) => {
    clear();
    if (conversationId) router.push({ pathname: '/chat/[id]', params: { id: conversationId } });
    else if (target.to) router.push({ pathname: '/chat/[id]', params: { id: 'new', user: target.to, name: target.name ?? '' } });
  };
  const confirm = () => {
    const [lng, lat] = getCenter();
    setError(null);
    send.mutate(
      { id: randomUUID(), lng, lat, ...(target.conversationId ? { conversationId: target.conversationId } : target.to ? { to: target.to } : {}) },
      { onSuccess: (cid) => backToChat(cid), onError: (e) => setError(errorKey(e)) },
    );
  };
  return (
    <>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Crosshair size={40} color={t.colors.primary} strokeWidth={2.5} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: t.spacing.md,
          right: t.spacing.md,
          bottom,
          padding: t.spacing.md,
          gap: t.spacing.sm,
          borderRadius: t.radius.card,
          backgroundColor: t.colors.surfaceRaised,
          borderWidth: 1,
          borderColor: t.colors.border,
        }}
      >
        <Text tone="secondary">{tr('chat.pickTitle')}</Text>
        {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
        <Button label={tr('chat.pickConfirm')} loading={send.isPending} onPress={confirm} />
        <Button label={tr('chat.pickCancel')} variant="ghost" disabled={send.isPending} onPress={() => backToChat(target.conversationId)} />
      </View>
    </>
  );
}
