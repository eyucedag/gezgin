import { randomUUID } from 'expo-crypto';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSendLocation } from '../features/messages/api';
import { ChatTargetList } from '../features/messages/ChatTargetList';

/** "Mesajla gönder" from a place card: pick a chat (or a followed person) and send the place as a location message. */
export default function SendPlace() {
  const { t: tr } = useTranslation();
  const { placeId, name } = useLocalSearchParams<{ placeId: string; name?: string }>();
  const send = useSendLocation();
  return (
    <ChatTargetList
      heading={name}
      confirmText={(person) => tr('chat.sendPlaceConfirm', { place: name ?? '', name: person })}
      send={(target, onSent) => send.mutate({ id: randomUUID(), placeId, ...target }, { onSuccess: onSent })}
      sending={send.isPending}
      error={send.error}
    />
  );
}
