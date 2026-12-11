import { localeTag } from '../../lib/i18n';
import { randomUUID } from 'expo-crypto';
import * as Location from 'expo-location';
import { Stack, router, useIsFocused } from 'expo-router';
import { MoreHorizontal } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorState, InlineMessage, READABLE, showActionMenu } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useAuthStore } from '../auth/authStore';
import { PLACE_FOCUS_ZOOM, useMapFocus } from '../map/focusStore';
import { PhotoPermissionError, PhotoTooLargeError, pickAndPrepareImage } from '../media/pickImage';
import { useOpenChat } from '../push/push';
import {
  useConversationDetail,
  useConversationPeople,
  useMarkRead,
  useMessageAction,
  useMessagePermission,
  useMessagePhotoUrls,
  useSendLocation,
  useSendMessage,
  useSendPhoto,
  useThread,
} from './api';
import { ChatInput } from './ChatInput';
import { ChatMessageRow } from './ChatMessageRow';
import { NO_PENDING, chatMode, mergeRows, type Row } from './chatRows';
import { outboxKey, useOutbox, type Pending } from './outbox';
import { useChatLocationPick } from './pickStore';
import { RequestBanner } from './RequestBanner';
import { isSameDay, useDayLabel } from './time';

/** A conversation: messages (newest at the bottom), attachments, request handling and the chat menu. */
export function ChatView({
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
  const sendPhoto = useSendPhoto();
  const sendLocation = useSendLocation();
  const startPick = useChatLocationPick((s) => s.start);
  const focusMap = useMapFocus((s) => s.focus);
  const act = useMessageAction();
  const markRead = useMarkRead();
  const dayLabel = useDayLabel();
  const clock = useMemo(() => new Intl.DateTimeFormat(localeTag(i18n.language), { timeStyle: 'short' }), [i18n.language]);
  const [text, setText] = useState('');
  const key = outboxKey(conversationId, newWith);
  const pending = useOutbox((st) => st.byChat[key]) ?? NO_PENDING;
  const setPending = (next: Pending[] | ((all: Pending[]) => Pending[])) => useOutbox.getState().update(key, next);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // KeyboardAvoidingView needs the distance from the window top (the header) to work below a navigation header.
  const [topOffset, setTopOffset] = useState(0);

  const d = detail.data;
  const group = !!d?.route_id;
  const people = useConversationPeople(conversationId, group);
  const senderName = (id: string | null) => (group && id ? people.data?.find((p) => p.user_id === id)?.display_name : undefined);
  const server = useMemo(() => thread.data?.pages.flat() ?? [], [thread.data]);
  const rows = useMemo(() => mergeRows(server, pending, me ?? null, conversationId ?? ''), [server, pending, me, conversationId]);

  // Drop what the server now has (the list above already hides it).
  useEffect(() => {
    if (!key || !pending.some((p) => server.some((m) => m.id === p.id))) return;
    const ids = new Set(server.map((m) => m.id));
    useOutbox.getState().update(key, (all) => all.filter((p) => !ids.has(p.id)));
  }, [key, server, pending]);

  const photoUrls = useMessagePhotoUrls(server.flatMap((m) => (m.photo_path ? [m.photo_path] : [])));

  // Its own message notifications are not shown as banners while this chat is on screen.
  const setOpenChat = useOpenChat((st) => st.set);
  useEffect(() => {
    if (!focused || !conversationId) return;
    setOpenChat(conversationId);
    return () => setOpenChat(null);
  }, [focused, conversationId, setOpenChat]);

  // Mark as read while the chat is on screen and something new from the other person arrived.
  const newestFromOther = server.find((m) => m.sender_id !== me)?.id;
  useEffect(() => {
    if (focused && conversationId && newestFromOther) markRead.mutate(conversationId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, conversationId, newestFromOther]);

  const deliver = (p: Pending) => {
    setError(null);
    setPending((all) => all.map((x) => (x.id === p.id ? { ...x, state: 'sending' } : x)));
    const target = conversationId ? { conversationId } : newWith ? { to: newWith } : {};
    const outbox = useOutbox.getState();
    // Promises (not per-call callbacks): the outcome is recorded even if the user has left the chat.
    const run =
      p.kind === 'text'
        ? send.mutateAsync({ id: p.id, body: p.body, ...target })
        : p.kind === 'photo'
          ? sendPhoto.mutateAsync({ id: p.id, image: p.image, ...target })
          : sendLocation.mutateAsync({ id: p.id, lng: p.lng, lat: p.lat, ...target });
    run.then(
      (cid) => {
        if (!conversationId) {
          outbox.rename(key, cid);
          onCreated(cid);
        }
      },
      (e: unknown) => {
        outbox.update(key, (all) => all.map((x) => (x.id === p.id ? { ...x, state: 'failed' } : x)));
        const code = (e as { code?: unknown }).code;
        setError(code === 'P0409' ? 'chat.errors.waiting' : e instanceof PhotoTooLargeError ? 'errors.photoTooLarge' : errorKey(e));
      },
    );
  };

  const enqueue = (p: Pending) => {
    setPending((all) => [...all, p]);
    deliver(p);
  };

  const submit = () => {
    const body = text.trim();
    if (!body) return;
    setText('');
    enqueue({ id: randomUUID(), kind: 'text', body, created_at: new Date().toISOString(), state: 'sending' });
  };

  const attachPhoto = async () => {
    setError(null);
    try {
      const image = await pickAndPrepareImage({ maxDimension: 1600, quality: 0.75 });
      if (image) enqueue({ id: randomUUID(), kind: 'photo', image, created_at: new Date().toISOString(), state: 'sending' });
    } catch (e) {
      setError(e instanceof PhotoPermissionError ? 'errors.photoPermissionDenied' : 'errors.generic');
    }
  };

  const attachMyLocation = async () => {
    setError(null);
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (!perm.granted) return setError('chat.locationPermission');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      enqueue({ id: randomUUID(), kind: 'location', lng: pos.coords.longitude, lat: pos.coords.latitude, created_at: new Date().toISOString(), state: 'sending' });
    } catch (e) {
      setError(errorKey(e));
    } finally {
      setLocating(false);
    }
  };

  // The map tab shows a "send this location" bar for this chat; it sends and comes back here.
  const pickOnMap = () => {
    startPick({ ...(conversationId ? { conversationId } : newWith ? { to: newWith } : {}), name: otherName });
    router.navigate('/');
  };

  const openAttach = () => {
    const actions = [
      { label: tr('chat.attachPhoto'), run: () => void attachPhoto() },
      { label: tr('chat.attachMyLocation'), run: () => void attachMyLocation() },
      { label: tr('chat.attachPickLocation'), run: pickOnMap },
    ];
    showActionMenu(actions, undefined, tr('common.cancel'));
  };

  const showOnMap = (m: Row) => {
    if (m.lng === null || m.lat === null) return;
    focusMap({ center: [m.lng, m.lat], zoom: PLACE_FOCUS_ZOOM, ...(m.place_id ? { placeId: m.place_id } : {}) });
    router.navigate('/');
  };

  const confirmDelete = (m: Row) =>
    Alert.alert(tr('chat.deleteConfirm'), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('chat.deleteMessage'), style: 'destructive', onPress: () => act.mutate({ kind: 'delete', id: m.id, photoPath: m.photo_path }, { onError: (e) => setError(errorKey(e)) }) },
    ]);

  const otherName = d?.other_name ?? newName ?? '';
  const openMenu = () => {
    if (!d) return;
    const actions = [
      ...(d.route_id ? [{ label: tr('chat.people'), run: () => router.push({ pathname: '/chat-people', params: { id: d.id } }) }] : []),
      d.route_id
        ? { label: tr('chat.openRoute'), run: () => router.push({ pathname: '/route/[id]', params: { id: d.route_id ?? '' } }) }
        : { label: tr('chat.viewProfile'), run: () => router.push({ pathname: '/u/[username]', params: { username: d.other_username ?? '' } }) },
      {
        label: tr(d.archived ? 'chat.unarchive' : 'chat.archive'),
        run: () =>
          act.mutate(
            { kind: 'archive', conversationId: d.id, archive: !d.archived },
            { onSuccess: () => (d.archived ? undefined : router.back()), onError: (e) => setError(errorKey(e)) },
          ),
      },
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
    showActionMenu(actions, undefined, tr('common.cancel'));
  };

  // What the bottom of the screen offers.
  const perm = conversationId ? null : permission.data;
  const mode = chatMode(conversationId, d, perm);

  const lastMine = rows.find((r) => r.sender_id === me && r.state === 'sent' && !r.deleted_at);
  const seenFooter = (r: Row) => {
    if (r.id !== lastMine?.id) return undefined;
    return d?.other_read_at && d.other_read_at >= r.created_at ? tr('chat.seen') : tr('chat.sent');
  };

  if (conversationId && detail.isError) return <ErrorState messageKey={errorKey(detail.error)} onRetry={() => void detail.refetch()} />;

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen
        options={{
          title: otherName,
          headerRight: d
            ? () => (
                <Pressable accessibilityRole="button" accessibilityLabel={tr('chat.menu')} onPress={openMenu} hitSlop={8} style={{ padding: t.spacing.xs }}>
                  <MoreHorizontal size={22} color={t.colors.onHeader} />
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
            contentContainerStyle={[{ padding: t.spacing.sm, gap: 2 }, READABLE]}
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
                <ChatMessageRow
                  item={item}
                  mine={mine}
                  dayLabel={!older || !isSameDay(older.created_at, item.created_at) ? dayLabel(item.created_at) : undefined}
                  time={clock.format(new Date(item.created_at))}
                  footer={group ? undefined : seenFooter(item)}
                  sender={senderName(item.sender_id)}
                  photoUrl={item.photo_path ? (photoUrls.data?.[item.photo_path] ?? null) : null}
                  onDelete={() => confirmDelete(item)}
                  onReport={() => router.push({ pathname: '/report', params: { kind: 'message', id: item.id, name: otherName } })}
                  onRetry={() => {
                    const p = pending.find((x) => x.id === item.id);
                    if (p) deliver(p);
                  }}
                  onShowOnMap={() => showOnMap(item)}
                />
              );
            }}
          />
          <View style={{ paddingHorizontal: t.spacing.sm, gap: t.spacing.xs }}>
            {locating ? <InlineMessage tone="secondary" text={tr('chat.locating')} /> : null}
            {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
            {act.error && !error ? <InlineMessage tone="danger" text={tr(errorKey(act.error))} /> : null}
            {mode === 'request' && d ? (
              <RequestBanner
                name={d.other_name}
                busy={act.isPending}
                onAccept={() => act.mutate({ kind: 'respond', conversationId: d.id, accept: true })}
                onDecline={() => act.mutate({ kind: 'respond', conversationId: d.id, accept: false }, { onSuccess: () => router.back() })}
              />
            ) : null}
            {mode === 'waiting' ? <InlineMessage tone="secondary" text={tr('chat.waiting')} /> : null}
            {mode === 'none' ? <InlineMessage tone="secondary" text={tr('chat.cannotMessage')} /> : null}
            {mode === 'input' && perm === 'request' && rows.length === 0 ? <InlineMessage tone="secondary" text={tr('chat.requestNote')} /> : null}
          </View>
          {mode === 'input' ? <ChatInput value={text} onChange={setText} onSend={submit} onAttach={openAttach} busy={false} attachBusy={locating} /> : null}
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}
