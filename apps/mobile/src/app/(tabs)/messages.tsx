import { GuestPrompt } from '../../features/auth/GuestPrompt';
import { useIsGuest } from '../../features/auth/authStore';
import { router } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { Avatar, Button, EmptyState, ErrorState, LoadingState, Text, TextField, useRefreshControl, READABLE, Hero } from '../../components/ui';
import { useAuthStore } from '../../features/auth/authStore';
import { useConversations, type Conversation } from '../../features/messages/api';
import { ConversationRow } from '../../features/messages/ConversationRow';
import { filterPeople } from '../../features/messages/filterPeople';
import { PushCard } from '../../features/push/PushCard';
import { avatarPublicUrl } from '../../features/profile/api';
import { useProfilePeople, type PersonRow } from '../../features/social/api';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

/** Messages tab: search among the people I follow to start a chat; otherwise my chats and the requests link. */
export default function MessagesTab() {
  const guest = useIsGuest();
  if (guest) return <GuestPrompt />;
  return <MessagesTabSigned />;
}

function MessagesTabSigned() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const refreshControl = useRefreshControl();
  const me = useAuthStore((s) => s.session?.user.id);
  const list = useConversations();
  const following = useProfilePeople(me, 'following');
  const [query, setQuery] = useState('');
  const searching = query.trim().length > 0;
  const matches = useMemo(() => filterPeople(following.data ?? [], query), [following.data, query]);

  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  const requests = list.data.filter((c) => c.is_request);
  const chats = list.data.filter((c) => !c.is_request && !c.archived);
  const archivedCount = list.data.filter((c) => !c.is_request && c.archived).length;

  const header = (
    <View style={{ gap: t.spacing.sm, marginBottom: t.spacing.sm }}>
      {!searching ? <PushCard /> : null}
      <TextField
        label={tr('chat.searchLabel')}
        placeholder={tr('chat.searchPlaceholder')}
        value={query}
        onChangeText={setQuery}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        maxLength={60}
      />
      {following.isError ? <Text tone="danger">{tr(errorKey(following.error))}</Text> : null}
      {!searching && requests.length > 0 ? (
        <Button label={tr('chat.requests', { count: requests.length })} variant="secondary" fullWidth={false} onPress={() => router.push('/message-requests')} />
      ) : null}
      {!searching && archivedCount > 0 ? (
        <Button label={tr('chat.archivedList', { count: archivedCount })} variant="ghost" fullWidth={false} onPress={() => router.push('/chats-archived')} />
      ) : null}
    </View>
  );
  // One list for both modes, so the search box (in the header) keeps focus while typing.
  type Item = { kind: 'person'; p: PersonRow } | { kind: 'chat'; c: Conversation };
  const items: Item[] = searching ? matches.map((p) => ({ kind: 'person', p })) : chats.map((c) => ({ kind: 'chat', c }));
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Hero title={tr('hero.messagesTitle')} subtitle={tr('hero.messagesSub', { chats: chats.length, requests: requests.length })} />
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={[{ padding: t.spacing.md, flexGrow: 1 }, READABLE]}
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        data={items}
        keyExtractor={(i) => (i.kind === 'person' ? `p:${i.p.id}` : `c:${i.c.id}`)}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.colors.border }} />}
        renderItem={({ item }) => (item.kind === 'person' ? <PersonToChat p={item.p} /> : <ConversationRow c={item.c} />)}
        ListEmptyComponent={
          searching ? (
            following.isSuccess ? (
              <Text tone="secondary">{tr(following.data.length === 0 ? 'chat.searchNoFollowing' : 'chat.searchEmpty')}</Text>
            ) : undefined
          ) : (
            <EmptyState icon={MessageCircle} title={tr('chat.listEmptyTitle')} body={tr('chat.listEmptyBody')} />
          )
        }
      />
    </View>
  );
}

/** A followed person in the search results; opens the existing chat with them or a new one. */
function PersonToChat({ p }: { p: PersonRow }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr('chat.startChat', { name: p.display_name })}
      onPress={() => router.push({ pathname: '/chat/[id]', params: { id: 'new', user: p.id, name: p.display_name } })}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, minHeight: 56, opacity: pressed ? 0.7 : 1 })}
    >
      <Avatar uri={avatarPublicUrl(p.avatar_path)} name={p.display_name} size={44} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {p.display_name}
        </Text>
        <Text variant="caption" tone="secondary" numberOfLines={1}>
          @{p.username}
        </Text>
      </View>
    </Pressable>
  );
}
