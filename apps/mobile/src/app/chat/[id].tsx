import { randomUUID } from 'expo-crypto';
import { Stack, router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { MoreHorizontal } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActionSheetIOS, ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, ErrorState, InlineMessage, LoadingState, Text } from '../../components/ui';
import { useAuthStore } from '../../features/auth/authStore';
import {
  useConversationDetail,
  useConversationWith,
  useMarkRead,
  useMessageAction,
  useMessagePermission,
  useSendMessage,
  useThread,
  type Message,
} from '../../features/messages/api';
import { ChatInput } from '../../features/messages/ChatInput';
import { MessageBubble, type BubbleState } from '../../features/messages/MessageBubble';
import { isSameDay, useDayLabel } from '../../features/messages/time';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

type Pending = { id: string; body: string; created_at: string; state: 'sending' | 'failed' };
type Row = (Message & { state: BubbleState }) | (Pending & { kind: 'text'; sender_id: string | null; deleted_at: null; conversation_id: string });

/** One chat. `id` is a conversation id, or "new" with `user` (and `name`) when starting from a profile. */
export default function Chat() {
  const params = useLocalSearchParams<{ id: string; user?: string; name?: string }>();
  const isNew = params.id === 'new';
  const existing = useConversationWith(isNew ? params.user : undefined);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const conversationId = !isNew ? params.id : (existing.data ?? createdId ?? undefined);
  if (isNew && existing.isPending) return <LoadingState />;
  if (isNew && existing.isError) return <ErrorState messageKey={errorKey(existing.error)} onRetry={() => void existing.refetch()} />;
  return <ChatView conversationId={conversationId} newWith={isNew ? params.user : undefined} newName={params.name} onCreated={setCreatedId} />;
}

function ChatView({
  conversationId,
  newWith,
  newName,
  onCreated,
}: {
  conversationId: string | undefined;
  newWith: string | undefined;
  newName: string | undefined;
  onCreated: (id: string) => void;
}) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const me = useAuthStore((s) => s.session?.user.id);
  const focused = useIsFocused();
  const detail = useConversationDetail(conversationId);
  const thread = useThread(conversationId);
  const permission = useMessagePermission(conversationId ? undefined : newWith);
  const send = useSendMessage();
  const act = useMessageAction();
  const markRead = useMarkRead();
  const dayLabel = useDayLabel();
  const clock = useMemo(() => new Intl.DateTimeFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { timeStyle: 'short' }), [i18n.language]);
  const [text, setText] = useState('');
  const [pending, setPending] = useState<Pending[]>([]);
  const [error, setError] = useState<string | null>(null);
  // KeyboardAvoidingView needs the distance from the window top (the header) to work below a navigation header.
  const [topOffset, setTopOffset] = useState(0);

  const d = detail.data;
  const server = useMemo(() => thread.data?.pages.flat() ?? [], [thread.data]);
  const rows: Row[] = useMemo(() => {
    const ids = new Set(server.map((m) => m.id));
    const local = pending
      .filter((p) => !ids.has(p.id))
      .map((p) => ({ ...p, kind: 'text' as const, sender_id: me ?? null, deleted_at: null, conversation_id: conversationId ?? '' }))
      .reverse();
    return [...local, ...server.map((m) => ({ ...m, state: 'sent' as const }))];
  }, [server, pending, me, conversationId]);

  // Mark as read while the chat is on screen and something new from the other person arrived.
  const newestFromOther = server.find((m) => m.sender_id !== me)?.id;
  useEffect(() => {
    if (focused && conversationId && newestFromOther) markRead.mutate(conversationId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, conversationId, newestFromOther]);

  const deliver = (p: Pending) => {
    setError(null);
    setPending((all) => all.map((x) => (x.id === p.id ? { ...x, state: 'sending' } : x)));
    send.mutate(
      { id: p.id, body: p.body, ...(conversationId ? { conversationId } : newWith ? { to: newWith } : {}) },
      {
        onSuccess: (cid) => {
          if (!conversationId) onCreated(cid);
        },
        onError: (e) => {
          setPending((all) => all.map((x) => (x.id === p.id ? { ...x, state: 'failed' } : x)));
          const code = (e as { code?: unknown }).code;
          setError(code === 'P0409' ? 'chat.errors.waiting' : errorKey(e));
        },
      },
    );
  };

  const submit = () => {
    const body = text.trim();
    if (!body) return;
    const p: Pending = { id: randomUUID(), body, created_at: new Date().toISOString(), state: 'sending' };
    setPending((all) => [...all, p]);
    setText('');
    deliver(p);
  };

  const confirmDelete = (m: Row) =>
    Alert.alert(tr('chat.deleteConfirm'), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('chat.deleteMessage'), style: 'destructive', onPress: () => act.mutate({ kind: 'delete', id: m.id }, { onError: (e) => setError(errorKey(e)) }) },
    ]);

  const otherName = d?.other_name ?? newName ?? '';
  const openMenu = () => {
    if (!d) return;
    const actions = [
      { label: tr('chat.viewProfile'), run: () => router.push({ pathname: '/u/[username]', params: { username: d.other_username } }) },
      {
        label: tr('chat.clearChat'),
        destructive: true,
        run: () =>
          Alert.alert(tr('chat.clearConfirm'), undefined, [
            { text: tr('common.cancel'), style: 'cancel' },
            {
              text: tr('chat.clearChat'),
              style: 'destructive',
              onPress: () => act.mutate({ kind: 'clear', conversationId: d.id }, { onSuccess: () => router.back(), onError: (e) => setError(errorKey(e)) }),
            },
          ]),
      },
    ];
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...actions.map((a) => a.label), tr('common.cancel')], cancelButtonIndex: actions.length, destructiveButtonIndex: 1 },
        (i) => actions[i]?.run(),
      );
    } else {
      Alert.alert(tr('chat.menu'), undefined, [
        ...actions.map((a) => ({ text: a.label, style: a.destructive ? ('destructive' as const) : ('default' as const), onPress: a.run })),
        { text: tr('common.cancel'), style: 'cancel' as const },
      ]);
    }
  };

  // What the bottom of the screen offers.
  const perm = conversationId ? null : permission.data;
  const mode: 'input' | 'request' | 'waiting' | 'none' | 'loading' = conversationId
    ? !d
      ? 'loading'
      : d.is_request
        ? 'request'
        : d.waiting
          ? 'waiting'
          : d.can_send
            ? 'input'
            : 'none'
    : !perm
      ? 'loading'
      : perm === 'direct' || perm === 'request'
        ? 'input'
        : perm === 'waiting'
          ? 'waiting'
          : 'none';

  const lastMine = rows.find((r) => r.sender_id === me && r.state === 'sent' && !r.deleted_at);
  const seenFooter = (r: Row) => {
    if (r.id !== lastMine?.id) return undefined;
    return d?.other_read_at && d.other_read_at >= r.created_at ? tr('chat.seen') : tr('chat.sent');
  };

  if (conversationId && detail.isError) return <ErrorState messageKey={errorKey(detail.error)} onRetry={() => void detail.refetch()} />;

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen
        options={{
          title: otherName,
          headerRight: d
            ? () => (
                <Pressable accessibilityRole="button" accessibilityLabel={tr('chat.menu')} onPress={openMenu} hitSlop={8} style={{ padding: 6 }}>
                  <MoreHorizontal size={22} color={t.colors.textPrimary} />
                </Pressable>
              )
            : undefined,
        }}
      />
      <View style={{ flex: 1 }} onLayout={(e) => {
          const target = e.currentTarget;
          if (typeof target !== 'number') target.measureInWindow((_x: number, y: number) => setTopOffset(y));
        }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={topOffset}>
          {thread.isError ? <InlineMessage tone="danger" text={tr(errorKey(thread.error))} /> : null}
          <FlatList
            inverted
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: t.spacing.sm, gap: 2 }}
            data={rows}
            keyExtractor={(r) => r.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            onEndReachedThreshold={0.3}
            onEndReached={() => {
              if (thread.hasNextPage && !thread.isFetchingNextPage) void thread.fetchNextPage();
            }}
            ListFooterComponent={thread.isFetchingNextPage || (conversationId && thread.isPending) ? <ActivityIndicator color={t.colors.primary} /> : undefined}
            renderItem={({ item, index }) => {
              const older = rows[index + 1];
              const mine = item.sender_id === me;
              return (
                <View>
                  {!older || !isSameDay(older.created_at, item.created_at) ? (
                    <Text variant="caption" tone="secondary" align="center" style={{ marginVertical: t.spacing.sm }}>
                      {dayLabel(item.created_at)}
                    </Text>
                  ) : null}
                  <MessageBubble
                    mine={mine}
                    body={item.body}
                    deleted={!!item.deleted_at}
                    time={clock.format(new Date(item.created_at))}
                    state={item.state}
                    footer={mine ? seenFooter(item) : undefined}
                    onLongPress={mine && item.state === 'sent' && !item.deleted_at ? () => confirmDelete(item) : undefined}
                    onRetry={item.state === 'failed' ? () => deliver({ id: item.id, body: item.body, created_at: item.created_at, state: 'failed' }) : undefined}
                  />
                </View>
              );
            }}
          />
          <View style={{ paddingHorizontal: t.spacing.sm, gap: t.spacing.xs }}>
            {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
            {act.error && !error ? <InlineMessage tone="danger" text={tr(errorKey(act.error))} /> : null}
            {mode === 'request' && d ? (
              <View style={{ gap: t.spacing.xs, paddingVertical: t.spacing.sm }}>
                <Text tone="secondary">{tr('chat.requestBanner', { name: d.other_name })}</Text>
                <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
                  <View style={{ flex: 1 }}>
                    <Button label={tr('chat.accept')} loading={act.isPending} onPress={() => act.mutate({ kind: 'respond', conversationId: d.id, accept: true })} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      label={tr('chat.decline')}
                      variant="secondary"
                      disabled={act.isPending}
                      onPress={() =>
                        Alert.alert(tr('chat.declineConfirm'), undefined, [
                          { text: tr('common.cancel'), style: 'cancel' },
                          {
                            text: tr('chat.decline'),
                            style: 'destructive',
                            onPress: () => act.mutate({ kind: 'respond', conversationId: d.id, accept: false }, { onSuccess: () => router.back() }),
                          },
                        ])
                      }
                    />
                  </View>
                </View>
              </View>
            ) : null}
            {mode === 'waiting' ? <InlineMessage tone="secondary" text={tr('chat.waiting')} /> : null}
            {mode === 'none' ? <InlineMessage tone="secondary" text={tr('chat.cannotMessage')} /> : null}
            {mode === 'input' && perm === 'request' && rows.length === 0 ? <InlineMessage tone="secondary" text={tr('chat.requestNote')} /> : null}
          </View>
          {mode === 'input' ? <ChatInput value={text} onChange={setText} onSend={submit} busy={false} /> : null}
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}
