import { Image } from 'expo-image';
import { Camera, X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Checkbox, InlineMessage, Text, TextField } from '../../components/ui';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { useAuthStore } from '../auth/authStore';
import { PhotoPermissionError, PhotoTooLargeError, pickImageAsset, type PickedAsset } from '../media/pickImage';
import { usePlacePhotos, useUploadPlacePhoto, type PhotoWithUrls } from './api';

const THUMB = 96;

/** Photo strip for a place: approved photos + the viewer's own pending ones, and an "add photo" flow. */
export function PlacePhotos({ placeId, placeName }: { placeId: string; placeName: string }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const me = useAuthStore((s) => s.session?.user.id);
  const photos = usePlacePhotos(placeId);
  const [viewing, setViewing] = useState<PhotoWithUrls | null>(null);
  const [adding, setAdding] = useState(false);
  const list = photos.data ?? [];

  return (
    <View style={{ gap: t.spacing.xs }}>
      <Text variant="heading">{tr('photos.title')}</Text>
      {photos.isPending ? <ActivityIndicator color={t.colors.primary} /> : null}
      {photos.isError ? <InlineMessage tone="danger" text={tr(errorKey(photos.error))} /> : null}
      {list.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.spacing.xs }}>
          {list.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="imagebutton"
              accessibilityLabel={p.caption ?? tr('photos.open')}
              onPress={() => p.status === 'approved' && setViewing(p)}
              style={{ width: THUMB, height: THUMB, borderRadius: t.radius.button, overflow: 'hidden', backgroundColor: t.colors.surfaceMuted }}
            >
              {p.thumbUrl ? <Image source={{ uri: p.thumbUrl }} style={{ width: THUMB, height: THUMB }} contentFit="cover" transition={120} /> : null}
              {p.status === 'pending' && p.uploader_id === me ? (
                <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)', padding: 2 }}>
                  <Text variant="caption" style={{ color: '#FFFFFF', fontSize: 11, textAlign: 'center' }}>
                    {tr('photos.pending')}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      ) : !photos.isPending && !photos.isError ? (
        <Text tone="secondary">{tr('photos.none')}</Text>
      ) : null}
      <Button label={tr('photos.add')} variant="secondary" onPress={() => setAdding(true)} />

      <PhotoViewer photo={viewing} onClose={() => setViewing(null)} />
      <AddPhotoModal visible={adding} placeId={placeId} placeName={placeName} onClose={() => setAdding(false)} />
    </View>
  );
}

function PhotoViewer({ photo, onClose }: { photo: PhotoWithUrls | null; onClose: () => void }) {
  const { t: tr } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={photo !== null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#000000' }}>
        {photo?.fullUrl ? <Image source={{ uri: photo.fullUrl }} style={{ flex: 1 }} contentFit="contain" /> : null}
        {photo?.caption ? (
          <Text style={{ color: '#FFFFFF', padding: 16, paddingBottom: 16 + insets.bottom }}>{photo.caption}</Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('common.close')}
          onPress={onClose}
          style={{ position: 'absolute', top: insets.top + 8, right: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' }}
        >
          <X size={24} color="#FFFFFF" />
        </Pressable>
      </View>
    </Modal>
  );
}

function AddPhotoModal({ visible, placeId, placeName, onClose }: { visible: boolean; placeId: string; placeName: string; onClose: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const insets = useSafeAreaInsets();
  const upload = useUploadPlacePhoto(placeId);
  const [stayed, setStayed] = useState(false);
  const [asset, setAsset] = useState<PickedAsset | null>(null);
  const [caption, setCaption] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const reset = () => {
    setStayed(false);
    setAsset(null);
    setCaption('');
    setError(null);
    setDone(false);
  };
  const close = () => {
    reset();
    onClose();
  };

  const pick = async () => {
    setError(null);
    try {
      const a = await pickImageAsset();
      if (a) setAsset(a);
    } catch (e) {
      setError(e instanceof PhotoPermissionError ? 'errors.photoPermissionDenied' : 'errors.generic');
    }
  };

  const send = () => {
    if (!asset) return;
    setError(null);
    upload.mutate(
      { asset, caption },
      {
        onSuccess: () => setDone(true),
        onError: (e) => setError(e instanceof PhotoTooLargeError ? 'errors.photoTooLarge' : errorKey(e)),
      },
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <Pressable accessibilityLabel={tr('common.close')} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' }} onPress={close} />
      <View
        accessibilityViewIsModal
        style={{
          backgroundColor: t.colors.surface,
          borderTopLeftRadius: t.radius.sheet,
          borderTopRightRadius: t.radius.sheet,
          padding: t.spacing.lg,
          paddingBottom: t.spacing.lg + insets.bottom,
          gap: t.spacing.md,
          maxHeight: '90%',
        }}
      >
        <ScrollView contentContainerStyle={{ gap: t.spacing.md }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          <Text variant="title" accessibilityRole="header">
            {tr('photos.addTitle', { name: placeName })}
          </Text>
          {done ? (
            <>
              <InlineMessage tone="success" text={tr('photos.sent')} />
              <Button label={tr('common.close')} onPress={close} />
            </>
          ) : (
            <>
              <Text tone="secondary">{tr('photos.rules')}</Text>
              <Checkbox label={tr('photos.stayed')} checked={stayed} onChange={setStayed} />
              {asset ? (
                <>
                  <Image source={{ uri: asset.uri }} style={{ width: '100%', height: 220, borderRadius: t.radius.card }} contentFit="cover" />
                  <Button label={tr('photos.change')} variant="ghost" fullWidth={false} onPress={() => void pick()} />
                </>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr('photos.choose')}
                  onPress={() => void pick()}
                  style={{ height: 140, borderRadius: t.radius.card, borderWidth: 2, borderStyle: 'dashed', borderColor: t.colors.border, alignItems: 'center', justifyContent: 'center', gap: t.spacing.xs }}
                >
                  <Camera size={28} color={t.colors.primary} />
                  <Text tone="brand">{tr('photos.choose')}</Text>
                </Pressable>
              )}
              <TextField label={`${tr('photos.caption')} (${tr('common.optional')})`} value={caption} onChangeText={setCaption} maxLength={200} />
              <Text variant="caption" tone="secondary">
                {tr('photos.privacy')}
              </Text>
              {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
              <Button label={tr('photos.send')} loading={upload.isPending} disabled={!stayed || !asset} onPress={send} />
              <Button label={tr('common.cancel')} variant="ghost" onPress={close} />
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
