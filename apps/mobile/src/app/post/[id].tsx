import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, View } from 'react-native';
import { Avatar, Button, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField, useUnsavedChanges } from '../../components/ui';
import { POST_LIMITS, useCommentAction, useComments, usePost, type Comment } from '../../features/posts/api';
import { LikeButton, PostHeader, PostPhotos, useDateTime } from '../../features/posts/PostCard';
import { MentionInput } from '../../features/mentions/MentionInput';
import { MentionText } from '../../features/mentions/MentionText';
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
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const postId = post.data?.id;
  const send = (thenLeave = false) => {
    if (!postId || text.trim().length === 0) return;
    act.mutate(
      { kind: 'add', postId, body: text, parentId: replyTo?.id ?? null },
      {
        onSuccess: () => {
          setText('');
          setReplyTo(null);
          if (thenLeave) leave(() => router.back());
        },
      },
    );
  };
  // An unsent comment is not lost silently when leaving the post.
  const leave = useUnsavedChanges({ dirty: text.trim().length > 0, onSave: () => send(true), saveLabelKey: 'posts.send' });
  if (post.isPending) return <LoadingState />;
  if (post.isError) return <ErrorState messageKey={errorKey(post.error)} onRetry={() => void post.refetch()} />;
  const p = post.data;
  if (!p)
    return (
      <Screen>
        <InlineMessage tone="secondary" text={tr('posts.notFound')} />
      </Screen>
    );
  const all = comments.data ?? [];
  const top = all.filter((c) => c.parent_id === null);
  const repliesOf = (id: string) => all.filter((c) => c.parent_id === id);
  const startReply = (c: Comment) => {
    setReplyTo(c);
    setText((v) => (v.includes(`@${c.author_username}`) ? v : `@${c.author_username} ${v}`));
  };
  return (
    <Screen>
      <Stack.Screen options={{ title: p.title ? tr('posts.blogBadge') : tr('posts.postTitle') }} />
      <PostHeader post={p} />
      {p.title ? <Text variant="title">{p.title}</Text> : null}
      {p.body ? (
        <MentionText selectable hashtags>
          {p.body}
        </MentionText>
      ) : null}
      <PostPhotos post={p} />
      <LikeButton liked={p.liked_by_me} count={p.like_count} target={{ postId: p.id }} disabled={p.status !== 'published'} />

      <View style={{ gap: t.spacing.sm, marginTop: t.spacing.sm }}>
        <Text variant="heading">{tr('posts.commentsTitle')}</Text>
        {comments.isError ? <InlineMessage tone="danger" text={tr(errorKey(comments.error))} /> : null}
        {comments.data?.length === 0 ? <Text tone="secondary">{tr('posts.noComments')}</Text> : null}
        {top.map((c) => (
          <View key={c.id}>
            <CommentRow comment={c} onReply={p.status === 'published' ? () => startReply(c) : undefined} />
            {repliesOf(c.id).map((r) => (
              <View key={r.id} style={{ marginLeft: 40 }}>
                <CommentRow comment={r} onReply={p.status === 'published' ? () => startReply(c) : undefined} />
              </View>
            ))}
          </View>
        ))}
        {p.status === 'published' ? (
          <>
            {replyTo ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs }}>
                <Text tone="secondary" style={{ flex: 1 }}>
                  {tr('posts.replyingTo', { name: replyTo.author_name })}
                </Text>
                <Button label={tr('common.cancel')} variant="ghost" fullWidth={false} onPress={() => setReplyTo(null)} />
              </View>
            ) : null}
            <MentionInput label={tr(replyTo ? 'posts.replyLabel' : 'posts.commentLabel')} value={text} onChangeText={setText} multiline maxLength={POST_LIMITS.commentMax} />
            {act.error ? <InlineMessage tone="danger" text={tr(errorKey(act.error))} /> : null}
            <Button label={tr('posts.send')} disabled={text.trim().length === 0} loading={act.isPending} onPress={() => send()} />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

function CommentRow({ comment: c, onReply }: { comment: Comment; onReply?: () => void }) {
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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={c.author_name}
        accessibilityHint={tr('map.friendProfile')}
        onPress={() => router.push({ pathname: '/u/[username]', params: { username: c.author_username } })}
      >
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
          <MentionText>{c.body}</MentionText>
        )}
        {!editing ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.md }}>
            <LikeButton liked={c.liked_by_me} count={c.like_count} target={{ commentId: c.id }} small />
            {onReply ? (
              <Pressable accessibilityRole="button" onPress={onReply} hitSlop={6} style={{ minHeight: 32, justifyContent: 'center' }}>
                <Text variant="caption" tone="brand">
                  {tr('posts.reply')}
                </Text>
              </Pressable>
            ) : null}
            {!c.is_mine ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/report', params: { kind: 'comment', id: c.id, name: c.author_name } })}
                hitSlop={6} style={{ minHeight: 32, justifyContent: 'center' }}
              >
                <Text variant="caption" tone="secondary">
                  {tr('report.action')}
                </Text>
              </Pressable>
            ) : null}
            {c.is_mine ? (
              <Pressable accessibilityRole="button" onPress={() => setEditing(true)} hitSlop={6} style={{ minHeight: 32, justifyContent: 'center' }}>
                <Text variant="caption" tone="brand">
                  {tr('posts.edit')}
                </Text>
              </Pressable>
            ) : null}
            {c.can_delete ? (
              <Pressable accessibilityRole="button" onPress={remove} hitSlop={6} style={{ minHeight: 32, justifyContent: 'center' }}>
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
