import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, View } from 'react-native';
import { Avatar, Button, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField } from '../../components/ui';
import { POST_LIMITS, useCommentAction, useComments, usePost, type Comment } from '../../features/posts/api';
import { PostHeader, PostPhotos, useDateTime } from '../../features/posts/PostCard';
import { avatarPublicUrl } from '../../features/profile/api';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

export default function PostDetail() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = usePost(id);
  const comments = useComments(id);
  const act = useCommentAction();
  const [text, setText] = useState('');
  if (post.isPending) return <LoadingState />;
  if (post.isError) return <ErrorState messageKey={errorKey(post.error)} onRetry={() => void post.refetch()} />;
  const p = post.data;
  if (!p)
    return (
      <Screen>
        <InlineMessage tone="secondary" text={tr('posts.notFound')} />
      </Screen>
    );
  const send = () => act.mutate({ kind: 'add', postId: p.id, body: text }, { onSuccess: () => setText('') });
  return (
    <Screen>
      <Stack.Screen options={{ title: p.title ? tr('posts.blogBadge') : tr('posts.postTitle') }} />
      <PostHeader post={p} />
      {p.title ? <Text variant="title">{p.title}</Text> : null}
      {p.body ? <Text selectable>{p.body}</Text> : null}
      <PostPhotos post={p} />

      <View style={{ gap: t.spacing.sm, marginTop: t.spacing.sm }}>
        <Text variant="heading">{tr('posts.commentsTitle')}</Text>
        {comments.isError ? <InlineMessage tone="danger" text={tr(errorKey(comments.error))} /> : null}
        {comments.data?.length === 0 ? <Text tone="secondary">{tr('posts.noComments')}</Text> : null}
        {comments.data?.map((c) => (
          <CommentRow key={c.id} comment={c} />
        ))}
        {p.status === 'published' ? (
          <>
            <TextField label={tr('posts.commentLabel')} value={text} onChangeText={setText} multiline maxLength={POST_LIMITS.commentMax} />
            {act.error ? <InlineMessage tone="danger" text={tr(errorKey(act.error))} /> : null}
            <Button label={tr('posts.send')} disabled={text.trim().length === 0} loading={act.isPending} onPress={send} />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

function CommentRow({ comment: c }: { comment: Comment }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const fmt = useDateTime();
  const act = useCommentAction();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(c.body);
  const remove = () =>
    Alert.alert(tr('posts.deleteCommentConfirm'), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('posts.delete'), style: 'destructive', onPress: () => act.mutate({ kind: 'delete', id: c.id }) },
    ]);
  return (
    <View style={{ flexDirection: 'row', gap: t.spacing.sm, paddingVertical: t.spacing.xs, borderTopWidth: 1, borderTopColor: t.colors.border }}>
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/u/[username]', params: { username: c.author_username } })}>
        <Avatar uri={avatarPublicUrl(c.author_avatar)} name={c.author_name} size={32} />
      </Pressable>
      <View style={{ flex: 1, gap: t.spacing.xxs }}>
        <Text variant="label">
          {c.author_name}{' '}
          <Text variant="caption" tone="secondary">
            · {fmt.format(new Date(c.created_at))}
            {c.edited_at ? ` · ${tr('posts.edited')}` : ''}
          </Text>
        </Text>
        {editing ? (
          <>
            <TextField label={tr('posts.commentLabel')} value={draft} onChangeText={setDraft} multiline maxLength={POST_LIMITS.commentMax} />
            <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
              <Button label={tr('common.save')} fullWidth={false} disabled={draft.trim().length === 0} loading={act.isPending} onPress={() => act.mutate({ kind: 'edit', id: c.id, body: draft }, { onSuccess: () => setEditing(false) })} />
              <Button label={tr('common.cancel')} variant="ghost" fullWidth={false} onPress={() => setEditing(false)} />
            </View>
          </>
        ) : (
          <Text>{c.body}</Text>
        )}
        {!editing && (c.is_mine || c.can_delete) ? (
          <View style={{ flexDirection: 'row', gap: t.spacing.md }}>
            {c.is_mine ? (
              <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={{ minHeight: t.minTouchTarget, justifyContent: 'center' }}>
                <Text variant="caption" tone="brand">
                  {tr('posts.edit')}
                </Text>
              </Pressable>
            ) : null}
            {c.can_delete ? (
              <Pressable accessibilityRole="button" onPress={remove} style={{ minHeight: t.minTouchTarget, justifyContent: 'center' }}>
                <Text variant="caption" tone="danger">
                  {tr('posts.delete')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        {act.error ? <InlineMessage tone="danger" text={tr(errorKey(act.error))} /> : null}
      </View>
    </View>
  );
}
