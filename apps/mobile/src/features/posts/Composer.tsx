import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, Checkbox, InlineMessage, TextField } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { PhotoPermissionError, PhotoTooLargeError, pickImageAsset, type PickedAsset } from '../media/pickImage';
import { POST_LIMITS, useCreatePost, validatePost } from './api';

/** The one share box: text (status), photos and — with "blog post" ticked — a titled long post. */
export function Composer() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const create = useCreatePost();
  const [body, setBody] = useState('');
  const [title, setTitle] = useState('');
  const [isBlog, setIsBlog] = useState(false);
  const [photos, setPhotos] = useState<PickedAsset[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const addPhoto = async () => {
    setError(null);
    try {
      const a = await pickImageAsset();
      if (a) setPhotos((p) => [...p, a].slice(0, POST_LIMITS.photosMax));
    } catch (e) {
      setError(e instanceof PhotoPermissionError ? 'errors.photoPermissionDenied' : 'errors.generic');
    }
  };

  const share = () => {
    const invalid = validatePost({ body, title, isBlog, photoCount: photos.length });
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    create.mutate(
      { body, title: isBlog ? title : null, photos },
      {
        onSuccess: () => {
          setBody('');
          setTitle('');
          setIsBlog(false);
          setPhotos([]);
          setOpen(false);
        },
        onError: (e) => setError(e instanceof PhotoTooLargeError ? 'errors.photoTooLarge' : errorKey(e)),
      },
    );
  };

  return (
    <View style={{ gap: t.spacing.sm, padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border }}>
      {isBlog ? (
        <TextField label={tr('posts.title')} value={title} onChangeText={setTitle} maxLength={POST_LIMITS.titleMax} />
      ) : null}
      <TextField
        label={tr(isBlog ? 'posts.blogBody' : 'posts.placeholder')}
        value={body}
        onChangeText={setBody}
        onFocus={() => setOpen(true)}
        multiline
        maxLength={isBlog ? POST_LIMITS.blogMax : POST_LIMITS.shortMax}
      />
      {photos.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {photos.map((p, i) => (
            <Pressable
              key={`${p.uri}-${i}`}
              accessibilityRole="button"
              accessibilityLabel={tr('posts.removePhoto', { n: i + 1 })}
              onPress={() => setPhotos((all) => all.filter((_, j) => j !== i))}
            >
              <Image source={{ uri: p.uri }} style={{ width: 72, height: 72, borderRadius: t.radius.button }} contentFit="cover" />
              <View style={{ position: 'absolute', top: 2, right: 2, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' }}>
                <X size={14} color="#FFFFFF" />
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
      {open || photos.length > 0 || body.length > 0 ? (
        <>
          <Checkbox label={tr('posts.asBlog')} checked={isBlog} onChange={setIsBlog} />
          <View style={{ flexDirection: 'row', gap: t.spacing.xs }}>
            {photos.length < POST_LIMITS.photosMax ? (
              <Button label={tr('posts.addPhoto')} variant="secondary" fullWidth={false} onPress={() => void addPhoto()} />
            ) : null}
            <View style={{ flex: 1 }}>
              <Button label={tr('posts.share')} loading={create.isPending} onPress={share} />
            </View>
          </View>
        </>
      ) : null}
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
    </View>
  );
}
