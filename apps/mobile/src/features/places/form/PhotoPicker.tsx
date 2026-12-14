import { PLACE_LIMITS } from '@gezgin/shared';
import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, InlineMessage, Text } from '../../../components/ui';
import { useTheme } from '../../../theme';
import { PhotoPermissionError, pickImageAsset, type PickedAsset } from '../../media/pickImage';
import { ChipRow, Section } from './FormParts';

/** Mandatory photos for a new place: thumbnails (tap to remove) and an add button. */
export function PhotoPicker({
  photos,
  onChange,
  existing = [],
  onRemoveExisting,
}: {
  photos: PickedAsset[];
  onChange: (update: (all: PickedAsset[]) => PickedAsset[]) => void;
  /** Photos already sent with a suggestion that came back for changes (tap to remove). */
  existing?: { id: string; uri: string | null }[];
  onRemoveExisting?: (id: string) => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [photoError, setPhotoError] = useState<string | null>(null);
  const pickPhoto = async () => {
    setPhotoError(null);
    try {
      const asset = await pickImageAsset();
      if (asset) onChange((p) => [...p, asset].slice(0, PLACE_LIMITS.photosMax - existing.length));
    } catch (e) {
      setPhotoError(e instanceof PhotoPermissionError ? 'errors.photoPermissionDenied' : 'errors.generic');
    }
  };
  return (
    <Section title={tr('place.new.photos')}>
      <Text variant="caption" tone="secondary">
        {tr('place.new.photosHint', { max: PLACE_LIMITS.photosMax })}
      </Text>
      <ChipRow>
        {existing.map((p, i) => (
          <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={tr('place.new.photoRemove', { n: i + 1 })} onPress={() => onRemoveExisting?.(p.id)}>
            <Image source={p.uri ? { uri: p.uri } : undefined} style={{ width: 88, height: 88, borderRadius: t.radius.card, backgroundColor: t.colors.surfaceMuted }} contentFit="cover" />
            <View style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: t.colors.mediaControl, alignItems: 'center', justifyContent: 'center' }}>
              <X size={16} color={t.colors.onMedia} />
            </View>
          </Pressable>
        ))}
        {photos.map((p, i) => (
          <Pressable
            key={`${p.uri}-${i}`}
            accessibilityRole="button"
            accessibilityLabel={tr('place.new.photoRemove', { n: i + 1 })}
            onPress={() => onChange((all) => all.filter((_, j) => j !== i))}
          >
            <Image source={{ uri: p.uri }} style={{ width: 88, height: 88, borderRadius: t.radius.card }} contentFit="cover" />
            <View style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: t.colors.mediaControl, alignItems: 'center', justifyContent: 'center' }}>
              <X size={16} color={t.colors.onMedia} />
            </View>
          </Pressable>
        ))}
      </ChipRow>
      {photos.length + existing.length < PLACE_LIMITS.photosMax ? <Button label={tr('place.new.photoAdd')} variant="secondary" onPress={() => void pickPhoto()} /> : null}
      {photoError ? <InlineMessage tone="danger" text={tr(photoError)} /> : null}
    </Section>
  );
}
