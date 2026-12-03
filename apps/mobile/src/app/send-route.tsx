import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSendRoute } from '../features/messages/api';
import { ChatTargetList } from '../features/messages/ChatTargetList';

/** "Mesajla gönder" from a route: pick a chat (or a followed person) and send a copy of the route. */
export default function SendRoute() {
  const { t: tr } = useTranslation();
  const { routeId, name } = useLocalSearchParams<{ routeId: string; name?: string }>();
  const send = useSendRoute();
  return (
    <ChatTargetList
      heading={name}
      note={tr('chat.sendRouteNote')}
      confirmText={(person) => tr('chat.sendRouteConfirm', { route: name ?? '', name: person })}
      send={(target, onSent) => send.mutate({ id: randomUUID(), routeId, ...target }, { onSuccess: onSent })}
      sending={send.isPending}
      error={send.error}
    />
  );
}
