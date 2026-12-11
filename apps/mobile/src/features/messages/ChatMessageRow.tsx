import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { LocationAttachment, PhotoAttachment, RouteAttachment } from './Attachments';
import type { Row } from './chatRows';
import { MessageBubble } from './MessageBubble';

/** One message in a chat, with a day heading above the first message of each day. */
export function ChatMessageRow({
  item,
  mine,
  dayLabel,
  time,
  footer,
  sender,
  photoUrl,
  onDelete,
  onReport,
  onRetry,
  onShowOnMap,
}: {
  item: Row;
  mine: boolean;
  /** Day heading, only on the first message of a day. */
  dayLabel: string | undefined;
  time: string;
  /** "Sent" / "Seen" under my last message. */
  footer: string | undefined;
  /** Sender name in group chats. */
  sender: string | undefined;
  photoUrl: string | null;
  onDelete: () => void;
  onReport: () => void;
  onRetry: () => void;
  onShowOnMap: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <View>
      {dayLabel ? (
        <Text variant="caption" tone="secondary" align="center" style={{ marginVertical: t.spacing.sm }}>
          {dayLabel}
        </Text>
      ) : null}
      <MessageBubble
        mine={mine}
        body={item.body}
        deleted={!!item.deleted_at}
        time={time}
        state={item.state}
        footer={mine ? footer : undefined}
        sender={mine ? undefined : sender}
        onLongPress={
          item.state !== 'sent' || item.deleted_at
            ? undefined
            : mine
              ? onDelete
              : () =>
                  Alert.alert(tr('chat.menu'), undefined, [
                    { text: tr('report.action'), onPress: onReport },
                    { text: tr('common.cancel'), style: 'cancel' },
                  ])
        }
        onRetry={item.state === 'failed' ? onRetry : undefined}
        attachment={
          item.kind === 'photo' ? (
            <PhotoAttachment uri={item.localUri ?? photoUrl} width={item.photo_width} height={item.photo_height} />
          ) : item.kind === 'location' && item.lng !== null && item.lat !== null ? (
            <LocationAttachment label={item.location_label} lng={item.lng} lat={item.lat} mine={mine} onOpen={onShowOnMap} />
          ) : item.kind === 'route' && item.route_snapshot ? (
            <RouteAttachment
              snapshot={item.route_snapshot}
              mine={mine}
              onOpen={() => router.push({ pathname: '/shared-route/[id]', params: { id: item.id } })}
            />
          ) : undefined
        }
      />
    </View>
  );
}
