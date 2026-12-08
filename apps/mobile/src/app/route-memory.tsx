import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, Checkbox, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField } from '../components/ui';
import { useJourneys } from '../features/journeys/store';
import { PhotoPermissionError, PhotoTooLargeError, pickImageAsset, type PickedAsset } from '../features/media/pickImage';
import { POST_LIMITS, useCreateRouteMemory } from '../features/posts/api';
import { ROUTE_CARD_FIELDS, type RouteCardField } from '../features/posts/routeCard';
import { useRoute } from '../features/routes/api';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** Make a route memory card: choose the route details to show, add a note and photos, share it on the profile. */
export default function RouteMemoryScreen() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { routeId } = useLocalSearchParams<{ routeId?: string }>();
  const route = useRoute(routeId);
  const create = useCreateRouteMemory();
  const [fields, setFields] = useState<RouteCardField[]>([...ROUTE_CARD_FIELDS]);
  const [body, setBody] = useState('');
  const [photos, setPhotos] = useState<PickedAsset[]>([]);
  const [error, setError] = useState<string | null>(null);

  if (route.isPending) return <LoadingState />;
  if (route.isError || !route.data || !routeId) return <ErrorState messageKey={route.isError ? errorKey(route.error) : 'routes.notFound'} />;

  const toggle = (f: RouteCardField, on: boolean) => setFields((cur) => (on ? [...cur, f] : cur.filter((x) => x !== f)));
  const addPhoto = async () => {
    setError(null);
    try {
      const a = await pickImageAsset();
      if (a) setPhotos((p) => [...p, a].slice(0, POST_LIMITS.photosMax));
    } catch (e) {
      setError(e instanceof PhotoPermissionError ? 'errors.photoPermissionDenied' : 'errors.generic');
    }
  };
  const share = async () => {
    setError(null);
    // A journey finished a moment ago may still be on the device; upload it first so its distance and time count.
    await useJourneys.getState().sync().catch(() => undefined);
    create.mutate(
      { routeId, fields, body, photos },
      {
        onSuccess: () => router.back(),
        onError: (e) => setError(e instanceof PhotoTooLargeError ? 'errors.photoTooLarge' : errorKey(e)),
      },
    );
  };

  return (
    <Screen>
      <View style={{ gap: t.spacing.md }}>
        <Text variant="heading">{route.data.title}</Text>
        <View style={{ gap: t.spacing.xxs }}>
          <Text variant="bodyStrong">{tr('memory.fieldsTitle')}</Text>
          {ROUTE_CARD_FIELDS.map((f) => (
            <Checkbox key={f} compact label={tr(`memory.fields.${f}`)} checked={fields.includes(f)} onChange={(on) => toggle(f, on)} />
          ))}
        </View>
        <TextField label={tr('memory.note')} value={body} onChangeText={setBody} multiline maxLength={2000} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {photos.map((p, i) => (
            <View key={p.uri}>
              <Image source={{ uri: p.uri }} style={{ width: 72, height: 72, borderRadius: t.radius.button }} contentFit="cover" />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('posts.removePhoto', { n: i + 1 })}
                onPress={() => setPhotos((cur) => cur.filter((x) => x !== p))}
                hitSlop={6}
                style={{ position: 'absolute', top: 2, right: 2, borderRadius: 12, backgroundColor: t.colors.mediaControl, padding: 2 }}
              >
                <X size={16} color={t.colors.onMedia} />
              </Pressable>
            </View>
          ))}
        </View>
        {photos.length < POST_LIMITS.photosMax ? <Button label={tr('posts.addPhoto')} variant="secondary" onPress={() => void addPhoto()} /> : null}
        {error ? <InlineMessage tone="danger" text={tr(error)} /> : null}
        <Button label={tr('memory.share')} loading={create.isPending} onPress={() => void share()} />
      </View>
    </Screen>
  );
}
