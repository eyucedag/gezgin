import { isValidHashtag, normalizeHashtag } from '@gezgin/shared';
import { router } from 'expo-router';
import { GuestPrompt } from '../../features/auth/GuestPrompt';
import { useIsGuest } from '../../features/auth/authStore';
import { Users } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { Button, EmptyState, InlineMessage, Text, TextField, useRefreshControl, READABLE, Hero } from '../../components/ui';
import { useFollowingFeed, type Post } from '../../features/posts/api';
import { PostCard } from '../../features/posts/PostCard';
import { useSearchPeople, type PersonRow } from '../../features/social/api';
import { PersonItem } from '../../features/social/PersonList';
import { errorKey } from '../../lib/errors';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { useTheme } from '../../theme';

/** Explore: people search on top; without a search, the posts of the people I follow. */
export default function ExploreTab() {
  const guest = useIsGuest();
  if (guest) return <GuestPrompt />;
  return <ExploreTabSigned />;
}

function ExploreTabSigned() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const refreshControl = useRefreshControl();
  const [text, setText] = useState('');
  const query = useDebouncedValue(text.trim(), 350);
  // "#etiket" in the box offers the tag's posts instead of a people search.
  const typedTag = text.trim().startsWith('#') ? text.trim().slice(1) : null;
  const searching = query.length >= 2 && typedTag === null;
  const results = useSearchPeople(typedTag === null ? query : '');
  const feed = useFollowingFeed();
  const posts: Post[] = feed.data?.pages.flat() ?? [];

  const search = (
    <View style={{ gap: t.spacing.xs }}>
      <TextField
        label={tr('people.searchLabel')}
        placeholder={tr('people.searchPlaceholder')}
        value={text}
        onChangeText={setText}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        maxLength={60}
        hint={tr('tags.searchHint')}
      />
      {typedTag !== null && isValidHashtag(typedTag) ? (
        <Button
          label={tr('tags.open', { tag: normalizeHashtag(typedTag) })}
          variant="secondary"
          fullWidth={false}
          onPress={() => router.push({ pathname: '/tag/[tag]', params: { tag: normalizeHashtag(typedTag) } })}
        />
      ) : null}
      {results.isError ? <InlineMessage tone="danger" text={tr(errorKey(results.error))} /> : null}
      {searching && results.isSuccess && results.data.length === 0 ? <Text tone="secondary">{tr('people.noResults')}</Text> : null}
    </View>
  );

  // One list for feed and search, so the search box (in the header) never remounts and keeps focus while typing.
  type Item = { kind: 'person'; p: PersonRow } | { kind: 'post'; post: Post };
  const items: Item[] = searching ? (results.data ?? []).map((p) => ({ kind: 'person', p })) : posts.map((post) => ({ kind: 'post', post }));

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Hero title={tr('hero.socialTitle')} subtitle={tr('hero.socialSub')} />
      <FlatList
        refreshControl={refreshControl}
        style={{ flex: 1 }}
        contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm }, READABLE]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="on-drag"
        data={items}
        keyExtractor={(i) => (i.kind === 'person' ? `p:${i.p.id}` : i.post.id)}
        ListHeaderComponent={
          <View style={{ gap: t.spacing.md }}>
            {search}
            {searching ? null : (
              <>
                <Text variant="heading">{tr('explore.feedTitle')}</Text>
                {feed.isPending ? <ActivityIndicator color={t.colors.primary} /> : null}
                {feed.isError ? <InlineMessage tone="danger" text={tr(errorKey(feed.error))} /> : null}
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          !searching && feed.isSuccess ? <EmptyState icon={Users} title={tr('explore.emptyTitle')} body={tr('explore.emptyBody')} /> : undefined
        }
        renderItem={({ item }) => (item.kind === 'person' ? <PersonItem item={item.p} /> : <PostCard post={item.post} />)}
        ListFooterComponent={
          !searching && feed.hasNextPage ? (
            <Button label={tr('posts.more')} variant="ghost" loading={feed.isFetchingNextPage} onPress={() => void feed.fetchNextPage()} />
          ) : undefined
        }
      />
    </View>
  );
}
