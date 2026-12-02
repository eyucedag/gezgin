import { Film } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, EmptyState, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField } from '../../components/ui';
import { usePendingVideoPosts, useReviewVideoPost, type Post } from '../../features/posts/api';
import { PostHeader, PostPhotos } from '../../features/posts/PostCard';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

/** Posts with a video waiting for review: watch, then approve or reject with a reason. */
export default function AdminVideos() {
  const { t: tr } = useTranslation();
  const list = usePendingVideoPosts();
  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  if (list.data.length === 0) return <EmptyState icon={Film} title={tr('admin.videos.title')} body={tr('admin.queueEmpty')} />;
  return (
    <Screen>
      {list.data.map((p) => (
        <Review key={p.id} post={p} />
      ))}
    </Screen>
  );
}

function Review({ post }: { post: Post }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const review = useReviewVideoPost();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={{ gap: t.spacing.sm, padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border }}>
      <PostHeader post={post} />
      {post.title ? <Text variant="heading">{post.title}</Text> : null}
      {post.body ? <Text>{post.body}</Text> : null}
      <PostPhotos post={post} />
      <TextField label={tr('admin.videos.reason')} value={reason} onChangeText={setReason} multiline maxLength={500} />
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
      {review.error ? <InlineMessage tone="danger" text={tr(errorKey(review.error))} /> : null}
      <Button label={tr('admin.videos.approve')} loading={review.isPending} onPress={() => review.mutate({ id: post.id, approve: true })} />
      <Button
        label={tr('admin.videos.reject')}
        variant="danger"
        disabled={review.isPending}
        onPress={() => {
          if (reason.trim().length < 3) {
            setError('admin.videos.reasonRequired');
            return;
          }
          setError(null);
          review.mutate({ id: post.id, approve: false, reason });
        }}
      />
    </View>
  );
}
