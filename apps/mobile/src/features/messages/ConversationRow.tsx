import { router } from 'expo-router';
import { Route } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Avatar, Text } from '../../components/ui';
import { useTheme } from '../../theme';
import { avatarPublicUrl } from '../profile/api';
import type { Conversation } from './api';
import { useShortTime } from './time';

/** One chat in the list: avatar, name, last message preview, time and unread count. */
export function ConversationRow({ c }: { c: Conversation }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const time = useShortTime();
  const preview = c.last_deleted
    ? tr('chat.deleted')
    : c.last_kind === 'photo'
      ? tr('chat.previewPhoto')
      : c.last_kind === 'location'
        ? tr('chat.previewLocation', { label: tr('chat.location') })
        : c.last_kind === 'route'
          ? tr('chat.previewRoute', { title: tr('chat.route') })
          : (c.last_body ?? '');
  const shown = c.last_is_mine ? tr('chat.you', { text: preview }) : preview;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('chat.open', { name: c.other_name })}
      accessibilityHint={c.unread > 0 ? tr('chat.unread', { count: c.unread }) : undefined}
      onPress={() => router.push({ pathname: '/chat/[id]', params: { id: c.id } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, paddingVertical: t.spacing.sm, opacity: pressed ? 0.7 : 1 })}
    >
      {c.route_id ? (
        // A route's group chat: the route sign instead of a person's photo.
        <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.primarySoft }}>
          <Route size={24} color={t.colors.primary} />
        </View>
      ) : (
        <Avatar uri={avatarPublicUrl(c.other_avatar)} name={c.other_name} size={48} />
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
          <Text variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
            {c.other_name}
          </Text>
          <Text variant="caption" tone="secondary">
            {time(c.last_message_at)}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
          <Text variant="caption" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
            {c.waiting ? `${tr('chat.waitingBadge')} · ${shown}` : shown}
          </Text>
          {c.unread > 0 ? (
            <View
              style={{
                minWidth: 20,
                height: 20,
                borderRadius: 10,
                paddingHorizontal: 5,
                backgroundColor: t.colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text variant="caption" tone="onPrimary" style={{ fontSize: 11, lineHeight: 14 }}>
                {c.unread > 99 ? '99+' : String(c.unread)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
