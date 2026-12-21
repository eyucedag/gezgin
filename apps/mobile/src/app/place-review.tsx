import { INTERACTION_LIMITS } from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, Checkbox, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField, useSavedNotice, useUnsavedChanges } from '../components/ui';
import { useDeleteReview, useMyPlaceState, useUpsertReview } from '../features/places/interactions';
import { StarInput } from '../features/places/Stars';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

export default function PlaceReview() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const mine = useMyPlaceState(id);
  if (mine.isPending) return <LoadingState />;
  // Without the saved review the form would start empty and overwrite it.
  if (mine.isError) return <ErrorState messageKey={errorKey(mine.error)} onRetry={() => void mine.refetch()} />;
  // Keyed so the form starts from the saved review once it has loaded.
  return <ReviewForm key={mine.data?.review ? 'edit' : 'new'} placeId={id} placeName={name ?? ''} initial={mine.data?.review ?? null} />;
}

function ReviewForm({ placeId, placeName, initial }: { placeId: string; placeName: string; initial: { rating: number; body: string; is_anonymous: boolean } | null }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const upsert = useUpsertReview();
  const remove = useDeleteReview();
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [body, setBody] = useState(initial?.body ?? '');
  const [anonymous, setAnonymous] = useState(initial?.is_anonymous ?? false);
  const error = upsert.error ?? remove.error;
  // Saved values; editing an existing review stays on this screen, so the baseline moves forward.
  const [base, setBase] = useState({ rating: initial?.rating ?? 0, body: initial?.body ?? '', anonymous: initial?.is_anonymous ?? false });
  const dirty = rating !== base.rating || body !== base.body || anonymous !== base.anonymous;
  const { notice, markSaved } = useSavedNotice(dirty);

  const save = () => {
    if (rating === 0) return;
    upsert.mutate(
      { placeId, rating, body: body.trim(), anonymous },
      {
        onSuccess: () => {
          // A first review is new content: go back. An edit stays here.
          if (!initial) return leave(() => router.back());
          setBase({ rating, body, anonymous });
          leave.afterSave(markSaved);
        },
      },
    );
  };
  const leave = useUnsavedChanges({ dirty, onSave: save, saveLabelKey: 'reviews.submit' });
  const confirmDelete = () =>
    Alert.alert(tr('reviews.deleteConfirm'), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('reviews.delete'), style: 'destructive', onPress: () => remove.mutate(placeId, { onSuccess: () => leave(() => router.back()) }) },
    ]);

  return (
    <Screen>
      {placeName ? <Text variant="heading">{placeName}</Text> : null}
      <View style={{ gap: t.spacing.xs }}>
        <Text variant="label" tone="secondary">
          {tr('reviews.ratingLabel')}
        </Text>
        <StarInput value={rating} onChange={setRating} />
      </View>
      <TextField
        label={`${tr('reviews.bodyLabel')} (${tr('common.optional')})`}
        hint={tr('reviews.bodyHint')}
        value={body}
        onChangeText={setBody}
        multiline
        maxLength={INTERACTION_LIMITS.reviewBodyMax}
      />
      <Checkbox label={tr('reviews.anonymous')} checked={anonymous} onChange={setAnonymous} />
      <Text variant="caption" tone="secondary">
        {tr(anonymous ? 'reviews.anonymousNote' : 'reviews.publicNote')}
      </Text>
      {error ? <InlineMessage tone="danger" text={tr(errorKey(error))} /> : null}
      {notice}
      <Button label={tr('reviews.submit')} disabled={rating === 0} loading={upsert.isPending} onPress={save} />
      {initial ? <Button label={tr('reviews.delete')} variant="danger" loading={remove.isPending} onPress={confirmDelete} /> : null}
    </Screen>
  );
}
