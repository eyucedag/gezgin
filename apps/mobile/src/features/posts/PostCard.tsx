import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Heart, MessageCircle, MoreHorizontal, Play, Video } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActionSheetIOS, Alert, Platform, Pressable, View } from 'react-native';
import { Avatar, InlineMessage, Text, cardShadow, PhotoViewer } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useIsAdmin } from '../places/api';
import { avatarPublicUrl } from '../profile/api';
import { useDeletePost, useMediaUrls, useSetPostStatus, useToggleLike, useVideoUrl, type Post } from './api';
import { MentionText } from '../mentions/MentionText';
import { RouteMemoryCard } from './RouteMemoryCard';
import { VideoView, useVideoPlayer } from 'expo-video';

export const useDateTime = () => {
  const { i18n } = useTranslation();
  return new Intl.DateTimeFormat(i18n.language === 'tr' ? 'tr-TR' : i18n.language, { dateStyle: 'medium', timeStyle: 'short' });
};

/** Photo grid with a full-screen viewer. */
export function PostPhotos({ post }: { post: Post }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const photos = post.media.filter((m) => m.kind === 'photo');
  const urls = useMediaUrls(photos.flatMap((m) => [m.thumb_path ?? m.storage_path, m.storage_path]));
  const [open, setOpen] = useState<string | null>(null);
  const video = post.media.find((m) => m.kind === 'video');
  const card = post.route_card ? <RouteMemoryCard card={post.route_card} /> : null;
  if (video) return <PostVideo path={video.storage_path} width={video.width} height={video.height} />;
  if (photos.length === 0) return card;
  const single = photos.length === 1;
  return (
    <View style={{ gap: t.spacing.xs }}>
    {card}
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xxs }}>
      {photos.map((m, i) => {
        const thumb = urls.data?.[single ? m.storage_path : (m.thumb_path ?? m.storage_path)];
        return (
          <Pressable
            key={m.id}
            accessibilityRole="imagebutton"
            accessibilityLabel={tr('posts.photoN', { n: i + 1 })}
            onPress={() => setOpen(urls.data?.[m.storage_path] ?? null)}
            style={single ? { width: '100%', aspectRatio: Math.max(0.6, Math.min(2, m.width / m.height)) } : { width: '32.5%', aspectRatio: 1 }}
          >
            {thumb ? (
              <Image source={{ uri: thumb }} style={{ flex: 1, borderRadius: t.radius.button }} contentFit="cover" />
            ) : (
              <View style={{ flex: 1, borderRadius: t.radius.button, backgroundColor: t.colors.surfaceMuted }} />
            )}
          </Pressable>
        );
      })}
      <PhotoViewer uri={open} onClose={() => setOpen(null)} />
    </View>
    </View>
  );
}

/** Short video with native controls; nothing plays until the viewer taps play. */
export function PostVideo({ path, width, height }: { path: string; width: number; height: number }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const url = useVideoUrl(path);
  const player = useVideoPlayer(url.data ?? null, (p) => {
    p.loop = false;
  });
  const [started, setStarted] = useState(false);
  const ratio = Math.max(0.56, Math.min(1.78, width / height));
  if (url.isError) return <InlineMessage tone="danger" text={tr(errorKey(url.error))} />;
  return (
    <View style={{ width: '100%', aspectRatio: ratio, borderRadius: t.radius.button, overflow: 'hidden', backgroundColor: t.colors.mediaBackdrop }} accessibilityLabel={tr('posts.video')}>
      {url.data ? <VideoView player={player} style={{ flex: 1 }} nativeControls={started} contentFit="contain" /> : null}
      {/* Until it plays, a still frame looks like a photo: show a play button and a "Video" tag. */}
      {started ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('posts.playVideo')}
          disabled={!url.data}
          onPress={() => {
            setStarted(true);
            player.play();
          }}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}
        >
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.colors.mediaControl, alignItems: 'center', justifyContent: 'center' }}>
            <Play size={30} color={t.colors.onMedia} fill={t.colors.onMedia} style={{ marginLeft: 4 }} />
          </View>
          <View
            style={{
              position: 'absolute',
              top: t.spacing.xs,
              left: t.spacing.xs,
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.spacing.xxs,
              paddingHorizontal: t.spacing.xs,
              paddingVertical: 2,
              borderRadius: t.radius.chip,
              backgroundColor: t.colors.mediaControl,
            }}
          >
            <Video size={14} color={t.colors.onMedia} />
            <Text variant="caption" style={{ color: t.colors.onMedia }}>
              {tr('posts.videoTag')}
            </Text>
          </View>
        </Pressable>
      )}
    </View>
  );
}

/** Heart + count. Second tap removes the like. */
export function LikeButton({ liked, count, target, disabled, small }: { liked: boolean; count: number; target: { postId: string } | { commentId: string }; disabled?: boolean; small?: boolean }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const like = useToggleLike();
  // Shows the new state at once; it is dropped when the server value arrives or the request fails.
  const [optimistic, setOptimistic] = useState<{ from: boolean } | null>(null);
  const toggled = optimistic !== null && optimistic.from === liked;
  const shownLiked = toggled ? !liked : liked;
  const shownCount = Math.max(0, count + (toggled ? (liked ? -1 : 1) : 0));
  const press = () => {
    setOptimistic({ from: shownLiked });
    like.mutate(target, {
      onError: (e) => {
        setOptimistic(null);
        Alert.alert(tr(errorKey(e)));
      },
    });
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={shownLiked ? tr('posts.unlike') : tr('posts.like')}
      accessibilityState={{ selected: shownLiked, disabled: disabled || like.isPending }}
      disabled={disabled || like.isPending}
      onPress={press}
      hitSlop={6}
      style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs, minHeight: small ? 32 : t.minTouchTarget }}
    >
      <Heart size={small ? 15 : 18} color={shownLiked ? t.colors.danger : t.colors.textSecondary} fill={shownLiked ? t.colors.danger : 'transparent'} />
      {shownCount > 0 ? <Text variant={small ? 'caption' : 'body'} tone="secondary">{String(shownCount)}</Text> : null}
    </Pressable>
  );
}

/** Author line + owner / admin menu (edit, delete, hide). */
export function PostHeader({ post }: { post: Post }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const fmt = useDateTime();
  const isAdmin = useIsAdmin();
  const del = useDeletePost();
  const setStatus = useSetPostStatus();
  const confirmDelete = () =>
    Alert.alert(tr('posts.deleteConfirm'), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('posts.delete'), style: 'destructive', onPress: () => del.mutate(post.id) },
    ]);
  const actions: { label: string; destructive?: boolean; run: () => void }[] = [
    ...(post.is_mine
      ? [
          { label: tr('posts.edit'), run: () => router.push({ pathname: '/post-edit', params: { id: post.id } }) },
          { label: tr('posts.delete'), destructive: true, run: confirmDelete },
        ]
      : []),
    ...(!post.is_mine
      ? [{ label: tr('report.action'), run: () => router.push({ pathname: '/report', params: { kind: 'post', id: post.id, name: post.author_name } }) }]
      : []),
    ...(isAdmin && !post.is_mine
      ? [{ label: post.status === 'hidden' ? tr('posts.unhide') : tr('posts.hide'), destructive: post.status !== 'hidden', run: () => setStatus.mutate({ id: post.id, status: post.status === 'hidden' ? 'published' : 'hidden' }) }]
      : []),
  ];
  const openMenu = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...actions.map((a) => a.label), tr('common.cancel')], cancelButtonIndex: actions.length, destructiveButtonIndex: actions.findIndex((a) => a.destructive) },
        (i) => actions[i]?.run(),
      );
    } else {
      Alert.alert(tr('posts.menu'), undefined, [...actions.map((a) => ({ text: a.label, style: a.destructive ? ('destructive' as const) : ('default' as const), onPress: a.run })), { text: tr('common.cancel'), style: 'cancel' as const }]);
    }
  };
  const error = del.error ?? setStatus.error;
  return (
    <View style={{ gap: t.spacing.xxs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/u/[username]', params: { username: post.author_username } })}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}
        >
          <Avatar uri={avatarPublicUrl(post.author_avatar)} name={post.author_name} size={40} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" numberOfLines={1}>
              {post.author_name}
            </Text>
            <Text variant="caption" tone="secondary">
              {fmt.format(new Date(post.created_at))}
              {post.edited_at ? ` · ${tr('posts.edited')}` : ''}
            </Text>
          </View>
        </Pressable>
        {actions.length > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel={tr('posts.menu')} onPress={openMenu} hitSlop={8} style={{ padding: t.spacing.xs }}>
            <MoreHorizontal size={22} color={t.colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      {post.status === 'hidden' ? <InlineMessage tone="danger" text={tr('posts.hiddenNote')} /> : null}
      {post.status === 'pending' ? <InlineMessage tone="secondary" text={tr('posts.pendingNote')} /> : null}
      {post.status === 'rejected' ? <InlineMessage tone="danger" text={tr('posts.rejectedNote', { reason: post.reject_reason ?? '' })} /> : null}
      {error ? <InlineMessage tone="danger" text={tr(errorKey(error))} /> : null}
    </View>
  );
}

/** Post in a list: blogs show the title and a short excerpt; tap opens the post with comments. */
export function PostCard({ post }: { post: Post }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const open = () => router.push({ pathname: '/post/[id]', params: { id: post.id } });
  return (
    <View style={[{ gap: t.spacing.xs, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface }, cardShadow(t.scheme)]}>
      <PostHeader post={post} />
      <Pressable accessibilityRole="button" onPress={open} style={{ gap: t.spacing.xs }}>
        {post.title ? (
          <>
            <Text variant="label" tone="brand">
              {tr('posts.blogBadge')}
            </Text>
            <Text variant="heading">{post.title}</Text>
          </>
        ) : null}
        {post.body ? <MentionText hashtags numberOfLines={post.title ? 4 : 12}>{post.body}</MentionText> : null}
      </Pressable>
      <PostPhotos post={post} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.lg }}>
        <LikeButton liked={post.liked_by_me} count={post.like_count} target={{ postId: post.id }} disabled={post.status !== 'published'} />
        <Pressable accessibilityRole="button" onPress={open} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs, minHeight: t.minTouchTarget }}>
          <MessageCircle size={18} color={t.colors.textSecondary} />
          <Text tone="secondary">{post.comment_count > 0 ? tr('posts.comments', { count: post.comment_count }) : tr('posts.writeComment')}</Text>
        </Pressable>
      </View>
    </View>
  );
}
