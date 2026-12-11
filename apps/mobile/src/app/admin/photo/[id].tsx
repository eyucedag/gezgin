import { localeTag } from '../../../lib/i18n';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField } from '../../../components/ui';
import { usePhoto, usePlaceNames, useReviewPhoto } from '../../../features/photos/api';
import { useUsernames } from '../../../features/submissions/api';
import { errorKey } from '../../../lib/errors';
import { useTheme } from '../../../theme';

export default function ReviewPhoto() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const photo = usePhoto(id);
  const review = useReviewPhoto();
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const p = photo.data;
  const names = useUsernames(p?.uploader_id ? [p.uploader_id] : []);
  const places = usePlaceNames(p?.place_id ? [p.place_id] : []);

  if (photo.isPending) return <LoadingState />;
  if (photo.isError) return <ErrorState messageKey={errorKey(photo.error)} onRetry={() => void photo.refetch()} />;
  if (!p) return <ErrorState messageKey="place.notFound" />;
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium', timeStyle: 'short' });

  const decide = (approve: boolean) => {
    setLocalError(null);
    if (!approve && reason.trim().length < 3) {
      setLocalError('admin.photoDetail.reasonRequired');
      return;
    }
    review.mutate(
      { id: p.id, approve, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          Alert.alert(tr('admin.detail.done'));
          router.back();
        },
      },
    );
  };

  return (
    <Screen>
      {p.fullUrl ? (
        <Image source={{ uri: p.fullUrl }} style={{ width: '100%', aspectRatio: p.width / p.height, borderRadius: t.radius.card }} contentFit="contain" />
      ) : null}
      <Text variant="bodyStrong">{tr('admin.photoDetail.place', { name: (p.place_id ? places.data?.[p.place_id] : null) ?? '…' })}</Text>
      <Text tone="secondary">
        {tr('admin.submittedBy', {
          user: p.uploader_id ? (names.data?.[p.uploader_id] ?? '…') : tr('admin.unknownUser'),
          date: fmt.format(new Date(p.created_at)),
        })}
      </Text>
      {p.caption ? <Text>{p.caption}</Text> : null}
      <Text variant="caption" tone="secondary">
        {tr('admin.photoDetail.stayed')}
      </Text>

      {p.status !== 'pending' ? (
        <InlineMessage tone="secondary" text={tr('admin.photoDetail.notAwaiting')} />
      ) : (
        <View style={{ gap: t.spacing.sm }}>
          <TextField label={tr('admin.photoDetail.reasonLabel')} value={reason} onChangeText={setReason} maxLength={500} />
          {localError ? <InlineMessage tone="danger" text={tr(localError)} /> : null}
          {review.error ? <InlineMessage tone="danger" text={tr(errorKey(review.error))} /> : null}
          <Button label={tr('admin.photoDetail.approve')} loading={review.isPending} onPress={() => decide(true)} />
          <Button label={tr('admin.photoDetail.reject')} variant="danger" disabled={review.isPending} onPress={() => decide(false)} />
        </View>
      )}
    </Screen>
  );
}
