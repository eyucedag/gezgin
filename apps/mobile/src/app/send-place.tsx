import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Pressable, View } from 'react-native';
import { Avatar, ErrorState, InlineMessage, LoadingState, Text, TextField, READABLE } from '../components/ui';
import { useAuthStore } from '../features/auth/authStore';
import { useConversations, useSendLocation } from '../features/messages/api';
import { filterPeople } from '../features/messages/filterPeople';
import { avatarPublicUrl } from '../features/profile/api';
import { useProfilePeople } from '../features/social/api';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

type Choice = { key: string; name: string; username: string; avatar: string | null; conversationId?: string; to?: string };

/** "Mesajla gönder" from a place card: pick a chat (or a followed person) and send the place as a location message. */
export default function SendPlace() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { placeId, name } = useLocalSearchParams<{ placeId: string; name?: string }>();
  const me = useAuthStore((s) => s.session?.user.id);
  const chats = useConversations();
  const following = useProfilePeople(me, 'following');
  const send = useSendLocation();
  const [query, setQuery] = useState('');

  const choices: Choice[] = useMemo(() => {
    // Chats I can write in first (newest), then followed people without a chat.
    const open = (chats.data ?? []).filter((c) => !c.is_request && !c.waiting);
    const withChat = new Set((chats.data ?? []).map((c) => c.other_id));
    const fromChats: Choice[] = open.map((c) => ({ key: c.id, name: c.other_name, username: c.other_username, avatar: c.other_avatar, conversationId: c.id }));
    const fromFollowing: Choice[] = (following.data ?? [])
      .filter((p) => !withChat.has(p.id))
      .map((p) => ({ key: p.id, name: p.display_name, username: p.username, avatar: p.avatar_path, to: p.id }));
    const all = [...fromChats, ...fromFollowing];
    const keep = new Set(filterPeople(all.map((c) => ({ id: c.key, username: c.username, display_name: c.name, avatar_path: c.avatar, is_private: false })), query).map((p) => p.id));
    return all.filter((c) => keep.has(c.key));
  }, [chats.data, following.data, query]);

  if (chats.isPending) return <LoadingState />;
  if (chats.isError) return <ErrorState messageKey={errorKey(chats.error)} onRetry={() => void chats.refetch()} />;

  const pick = (c: Choice) =>
    Alert.alert(tr('chat.sendPlaceConfirm', { place: name ?? '', name: c.name }), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      {
        text: tr('chat.send'),
        onPress: () =>
          send.mutate(
            { id: randomUUID(), placeId, ...(c.conversationId ? { conversationId: c.conversationId } : { to: c.to }) },
            { onSuccess: (cid) => router.replace({ pathname: '/chat/[id]', params: { id: cid } }) },
          ),
      },
    ]);

  return (
    <FlatList
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md, flexGrow: 1 }, READABLE]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="on-drag"
      data={choices}
      keyExtractor={(c) => c.key}
      ListHeaderComponent={
        <View style={{ gap: t.spacing.sm, marginBottom: t.spacing.sm }}>
          {name ? <Text variant="heading">{name}</Text> : null}
          <TextField label={tr('chat.searchLabel')} placeholder={tr('chat.searchPlaceholder')} value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} maxLength={60} />
          {send.error ? <InlineMessage tone="danger" text={tr(errorKey(send.error))} /> : null}
        </View>
      }
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.colors.border }} />}
      ListEmptyComponent={<Text tone="secondary">{tr(query ? 'chat.searchEmpty' : 'chat.searchNoFollowing')}</Text>}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          disabled={send.isPending}
          onPress={() => pick(item)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, minHeight: 56, opacity: pressed ? 0.7 : 1 })}
        >
          <Avatar uri={avatarPublicUrl(item.avatar)} name={item.name} size={44} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {item.name}
            </Text>
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              @{item.username}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}
