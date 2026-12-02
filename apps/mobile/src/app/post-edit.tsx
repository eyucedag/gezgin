import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField, useUnsavedChanges } from '../components/ui';
import { POST_LIMITS, useDeletePostPhoto, useEditPost, useMediaUrls, usePost, validatePost, type Post } from '../features/posts/api';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

export default function PostEdit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const post = usePost(id);
  if (post.isPending) return <LoadingState />;
  if (post.isError) return <ErrorState messageKey={errorKey(post.error)} onRetry={() => void post.refetch()} />;
  if (!post.data || !post.data.is_mine) return <ErrorState messageKey="errors.forbidden" />;
  return <EditForm post={post.data} />;
}

function EditForm({ post }: { post: Post }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const edit = useEditPost();
  const removePhoto = useDeletePostPhoto();
  const photos = post.media.filter((m) => m.kind === 'photo');
  const urls = useMediaUrls(photos.map((m) => m.thumb_path ?? m.storage_path));
  const isBlog = post.title !== null;
  const [title, setTitle] = useState(post.title ?? '');
  const [body, setBody] = useState(post.body);
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    const invalid = validatePost({ body, title, isBlog, photoCount: post.media.length });
    if (invalid) {
      setError(invalid);
      return;
    }
    edit.mutate({ id: post.id, body, title: isBlog ? title : null }, { onSuccess: () => leave(() => router.back()), onError: (e) => setError(errorKey(e)) });
  };
  const leave = useUnsavedChanges({ dirty: title !== (post.title ?? '') || body !== post.body, onSave: save });
  const confirmRemove = (mediaId: string) =>
    Alert.alert(tr('posts.removePhotoConfirm'), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('posts.delete'), style: 'destructive', onPress: () => removePhoto.mutate(mediaId, { onError: (e) => setError(errorKey(e)) }) },
    ]);
  return (
    <Screen>
      {isBlog ? <TextField label={tr('posts.title')} value={title} onChangeText={setTitle} maxLength={POST_LIMITS.titleMax} /> : null}
      <TextField label={tr(isBlog ? 'posts.blogBody' : 'posts.placeholder')} value={body} onChangeText={setBody} multiline maxLength={isBlog ? POST_LIMITS.blogMax : POST_LIMITS.shortMax} />
      {photos.length > 0 ? (
        <View style={{ gap: t.spacing.xs }}>
          <Text variant="label" tone="secondary">
            {tr('posts.photos')}
          </Text>
          {photos.map((m, i) => (
            <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
              {urls.data?.[m.thumb_path ?? m.storage_path] ? (
                <Image source={{ uri: urls.data[m.thumb_path ?? m.storage_path] }} style={{ width: 64, height: 64, borderRadius: t.radius.button }} contentFit="cover" />
              ) : (
                <View style={{ width: 64, height: 64, borderRadius: t.radius.button, backgroundColor: t.colors.surfaceMuted }} />
              )}
              <Button label={tr('posts.removePhoto', { n: i + 1 })} variant="ghost" fullWidth={false} disabled={removePhoto.isPending} onPress={() => confirmRemove(m.id)} />
            </View>
          ))}
        </View>
      ) : null}
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
      <Button label={tr('common.save')} loading={edit.isPending} onPress={save} />
    </Screen>
  );
}
