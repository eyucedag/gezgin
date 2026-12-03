import { isValidHashtag, normalizeHashtag } from '@gezgin/shared';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Hash } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { Button, EmptyState, ErrorState, InlineMessage, LoadingState, useRefreshControl, READABLE } from '../../components/ui';
import { useTagPosts } from '../../features/posts/api';
import { PostCard } from '../../features/posts/PostCard';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

/** Posts with a #tag (opened from a tag in a post or from the Explore search). */
export default function TagPosts() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const refreshControl = useRefreshControl();
  const params = useLocalSearchParams<{ tag: string }>();
  const raw = params.tag ?? '';
  const valid = isValidHashtag(raw.replace(/^#/, ''));
  const tag = valid ? normalizeHashtag(raw) : undefined;
  const posts = useTagPosts(tag);

  const header = <Stack.Screen options={{ title: tr('tags.title', { tag: tag ?? raw }) }} />;
  if (!tag)
    return (
      <View style={{ flex: 1, padding: t.spacing.md, backgroundColor: t.colors.background }}>
        {header}
        <InlineMessage tone="danger" text={tr('tags.invalid')} />
      </View>
    );
  if (posts.isPending) return <LoadingState />;
  if (posts.isError) return <ErrorState messageKey={errorKey(posts.error)} onRetry={() => void posts.refetch()} />;
  return (
    <>
      {header}
      <FlatList
        style={{ flex: 1, backgroundColor: t.colors.background }}
        contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm, flexGrow: 1 }, READABLE]}
        refreshControl={refreshControl}
        data={posts.data.pages.flat()}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard post={item} />}
        ListEmptyComponent={<EmptyState icon={Hash} title={tr('tags.empty')} body={tr('tags.emptyBody')} />}
        ListFooterComponent={
          posts.hasNextPage ? (
            <Button label={tr('tags.loadMore')} variant="ghost" loading={posts.isFetchingNextPage} onPress={() => void posts.fetchNextPage()} />
          ) : undefined
        }
      />
    </>
  );
}
