import { Image } from 'expo-image';
import { Clapperboard, FileText, ImagePlus, X, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, InlineMessage, Text, TextField, cardShadow } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { PhotoPermissionError, PhotoTooLargeError, pickImageAsset, type PickedAsset } from '../media/pickImage';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { MentionInput } from '../mentions/MentionInput';
import { POST_LIMITS, VideoTooLargeError, VideoTooLongError, checkVideo, useCreatePost, validatePost, type PickedVideo } from './api';

/** The one share box: text (status), photos and — with "blog post" ticked — a titled long post. */
export function Composer() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const create = useCreatePost();
  const [body, setBody] = useState('');
  const [title, setTitle] = useState('');
  const [isBlog, setIsBlog] = useState(false);
  const [photos, setPhotos] = useState<PickedAsset[]>([]);
  const [video, setVideo] = useState<PickedVideo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const addPhoto = async () => {
    setError(null);
    try {
      const a = await pickImageAsset();
      if (a) setPhotos((p) => [...p, a].slice(0, POST_LIMITS.photosMax));
    } catch (e) {
      setError(e instanceof PhotoPermissionError ? 'errors.photoPermissionDenied' : 'errors.generic');
    }
  };

  const addVideo = async () => {
    setError(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) throw new PhotoPermissionError('permission');
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        videoMaxDuration: 30,
        // iOS re-encodes to medium quality (smaller upload); Android keeps the file, the size limit still applies.
        videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
        allowsEditing: true,
      });
      const a = res.canceled ? undefined : res.assets[0];
      if (!a) return;
      const v: PickedVideo = {
        uri: a.uri,
        width: a.width,
        height: a.height,
        durationMs: a.duration ?? 0,
        sizeBytes: a.fileSize ?? new File(a.uri).size,
        mimeType: a.mimeType === 'video/quicktime' || a.uri.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'video/mp4',
      };
      checkVideo(v);
      setVideo(v);
    } catch (e) {
      setError(
        e instanceof VideoTooLongError
          ? 'posts.errors.videoTooLong'
          : e instanceof VideoTooLargeError
            ? 'posts.errors.videoTooLarge'
            : e instanceof PhotoPermissionError
              ? 'errors.photoPermissionDenied'
              : 'errors.generic',
      );
    }
  };

  const share = () => {
    const invalid = validatePost({ body, title, isBlog, photoCount: photos.length + (video ? 1 : 0) });
    if (invalid) {
      setError(invalid);
      return;
    }
    setError(null);
    create.mutate(
      { body, title: isBlog ? title : null, photos, video },
      {
        onSuccess: () => {
          setBody('');
          setTitle('');
          setIsBlog(false);
          setPhotos([]);
          setVideo(null);
          setOpen(false);
          if (video) setNotice('posts.videoSent');
        },
        onError: (e) => setError(e instanceof PhotoTooLargeError ? 'errors.photoTooLarge' : errorKey(e)),
      },
    );
  };

  // Collapsed: one slim line; tapping it opens the full share box with the keyboard.
  if (!open && body.length === 0 && photos.length === 0 && !video && !isBlog)
    return (
      <View style={{ gap: t.spacing.xs }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('posts.placeholder')}
          onPress={() => setOpen(true)}
          style={({ pressed }) => ({
            minHeight: t.minTouchTarget,
            justifyContent: 'center',
            paddingHorizontal: t.spacing.md,
            borderRadius: t.radius.chip,
            borderWidth: 1,
            borderColor: t.colors.border,
            backgroundColor: t.colors.surface,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text tone="secondary">{tr('posts.placeholder')}</Text>
        </Pressable>
        {notice ? <InlineMessage tone="success" text={tr(notice)} /> : null}
      </View>
    );

  return (
    <View style={[{ gap: t.spacing.xs, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface }, cardShadow(t.scheme)]}>
      {isBlog ? (
        <TextField label={tr('posts.title')} value={title} onChangeText={setTitle} maxLength={POST_LIMITS.titleMax} />
      ) : null}
      <MentionInput
        label={tr(isBlog ? 'posts.blogBody' : 'posts.composeLabel')}
        hint={tr('posts.composeHint')}
        placeholder={isBlog ? undefined : tr('posts.placeholder')}
        value={body}
        onChangeText={setBody}
        onFocus={() => setOpen(true)}
        autoFocus={body.length === 0 && photos.length === 0 && !isBlog}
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
              <View style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: t.colors.mediaControl, alignItems: 'center', justifyContent: 'center' }}>
                <X size={16} color={t.colors.onMedia} />
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
      {video ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
          <Text style={{ flex: 1 }}>{tr('posts.videoChosen', { seconds: Math.round(video.durationMs / 1000) })}</Text>
          <Button label={tr('posts.removeVideo')} variant="ghost" fullWidth={false} onPress={() => setVideo(null)} />
        </View>
      ) : null}
      {/* One toolbar: photo / video / blog on the left, cancel + share on the right. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs }}>
        {!video && photos.length < POST_LIMITS.photosMax ? <Tool icon={ImagePlus} label={tr('posts.addPhoto')} onPress={() => void addPhoto()} /> : null}
        {!video && photos.length === 0 ? <Tool icon={Clapperboard} label={tr('posts.addVideo')} onPress={() => void addVideo()} /> : null}
        <Tool icon={FileText} label={tr('posts.asBlog')} active={isBlog} onPress={() => setIsBlog((v) => !v)} />
        <View style={{ flex: 1 }} />
        {body.length === 0 && photos.length === 0 && !video ? (
          <Button
            label={tr('common.cancel')}
            variant="ghost"
            fullWidth={false}
            onPress={() => {
              setIsBlog(false);
              setTitle('');
              setError(null);
              setOpen(false);
            }}
          />
        ) : null}
        <Button label={tr('posts.share')} fullWidth={false} loading={create.isPending} onPress={share} />
      </View>
      {video ? (
        <Text variant="caption" tone="secondary">
          {tr('posts.videoReviewNote')}
        </Text>
      ) : null}
      {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
      {notice ? <InlineMessage tone="success" text={tr(notice)} /> : null}
    </View>
  );
}

function Tool({ icon: Icon, label, active, onPress }: { icon: LucideIcon; label: string; active?: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={active === undefined ? undefined : { selected: active }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? t.colors.primary : 'transparent',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon size={22} color={active ? t.colors.textOnPrimary : t.colors.primary} />
    </Pressable>
  );
}
