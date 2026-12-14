import { localeTag } from '../../../lib/i18n';
import { ATTRIBUTE_DEFS, attributesForAll, subcategoryBySlug } from '@gezgin/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image } from 'expo-image';
import { ActivityIndicator, Alert, Linking, View } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField } from '../../../components/ui';
import { MapView } from '../../../features/map/MapView';
import { MAP_STYLE_URL } from '../../../features/map/config';
import { formatDistance } from '../../../features/places/geo';
import { useSubmissionPhotos } from '../../../features/photos/api';
import { StatusBadge } from '../../../features/submissions/StatusBadge';
import {
  useClaimSubmission,
  useDuplicateCandidates,
  useReviewSubmission,
  useSubmission,
  useUsernames,
  type ReviewAction,
} from '../../../features/submissions/api';
import { useAuthStore } from '../../../features/auth/authStore';
import { errorKey } from '../../../lib/errors';
import { useTheme } from '../../../theme';

export default function ReviewSubmission() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useAuthStore((s) => s.session?.user.id);
  const sub = useSubmission(id);
  const claim = useClaimSubmission();
  const review = useReviewSubmission();
  const [feedback, setFeedback] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const claimed = useRef(false);
  const s = sub.data;
  const names = useUsernames(s?.submitter_id ? [s.submitter_id] : []);
  const photos = useSubmissionPhotos(s?.id ?? null);
  const duplicates = useDuplicateCandidates(s ? { lng: s.lng, lat: s.lat, subcategory: s.subcategory, name: s.name } : null);
  const locale = localeTag(i18n.language);
  const fmt = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 5 }), [locale]);

  // Opening a pending submission marks it "in review" and locks it for 30 min.
  useEffect(() => {
    if (!s || claimed.current || s.status !== 'pending_review') return;
    claimed.current = true;
    claim.mutate(s.id);
  }, [s, claim]);

  if (sub.isPending) return <LoadingState />;
  if (sub.isError) return <ErrorState messageKey={errorKey(sub.error)} onRetry={() => void sub.refetch()} />;
  if (!s) return <ErrorState messageKey="place.notFound" />;

  const awaiting = s.status === 'pending_review' || s.status === 'in_review';
  const lockedByOther = !!s.locked_by && s.locked_by !== me && !!s.locked_until && new Date(s.locked_until) > new Date();
  const category = subcategoryBySlug(s.subcategory)?.category ?? '';

  const act = (action: ReviewAction) => {
    setLocalError(null);
    if (action !== 'approve' && feedback.trim().length < 3) {
      setLocalError('admin.detail.feedbackRequired');
      return;
    }
    const run = () =>
      review.mutate(
        { id: s.id, action, feedback: feedback.trim() || undefined },
        {
          onSuccess: () => {
            Alert.alert(tr('admin.detail.done'));
            router.back();
          },
        },
      );
    if (action === 'approve') Alert.alert(tr('admin.detail.approve'), s.name, [{ text: tr('common.cancel'), style: 'cancel' }, { text: tr('admin.detail.approve'), onPress: run }]);
    else run();
  };

  const attrs = attributesForAll([s.subcategory, ...s.extra_subcategories]).filter((d) => s.attributes[d.key] !== undefined);
  const attrValue = (key: string, v: string | boolean) =>
    ATTRIBUTE_DEFS.find((d) => d.key === key)?.type === 'text' ? String(v) : tr(`attributes.${key}.options.${String(v)}`);

  return (
    <Screen>
      <View style={{ height: 220, borderRadius: t.radius.card, overflow: 'hidden', borderWidth: 1, borderColor: t.colors.border }}>
        <MapView
          styleUrl={MAP_STYLE_URL}
          initialCenter={[s.lng, s.lat]}
          initialZoom={15}
          background={t.colors.background}
          userDotColor={t.colors.info}
          clusterColor={t.colors.primary}
          language={i18n.language}
          userLocation={null}
          places={[{ id: s.id, lng: s.lng, lat: s.lat, c: category, s: s.subcategory }]}
          longPressEnabled={false}
        />
      </View>
      <Text variant="caption" tone="secondary">
        {tr('admin.detail.location', { lat: fmt.format(s.lat), lng: fmt.format(s.lng) })}
      </Text>

      <Text variant="title" accessibilityRole="header">
        {s.name}
      </Text>
      <Text tone="secondary">
        {tr(`subcategories.${s.subcategory}`)} · {tr(`categories.${category}`)}
      </Text>
      {s.extra_subcategories.length > 0 ? (
        <Text variant="caption" tone="secondary">
          {tr('place.alsoIn', { list: s.extra_subcategories.map((x) => tr(`subcategories.${x}`)).join(', ') })}
        </Text>
      ) : null}
      <StatusBadge status={s.status} />
      <Text tone="secondary">
        {tr('admin.submittedBy', {
          user: s.submitter_id ? (names.data?.[s.submitter_id] ?? '…') : tr('admin.systemSubmitter'),
          date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(s.created_at)),
        })}
      </Text>
      {s.description ? <Text>{s.description}</Text> : null}

      {attrs.map((d) => (
        <View key={d.key} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: t.spacing.md }}>
          <Text tone="secondary">{tr(`attributes.${d.key}.label`)}</Text>
          <Text>{attrValue(d.key, s.attributes[d.key] as string | boolean)}</Text>
        </View>
      ))}

      <View style={{ gap: t.spacing.xxs }}>
        <Text variant="label" tone="secondary">
          {tr('place.sources')}
        </Text>
        <Text>
          {tr(`sourceKinds.${s.source_kind}`)}
          {s.source_name ? ` · ${s.source_name}` : ''}
        </Text>
        {s.source_url?.startsWith('https://') ? (
          <Button label={s.source_url.replace(/^https:\/\//, '')} variant="ghost" fullWidth={false} onPress={() => void Linking.openURL(s.source_url ?? '')} />
        ) : null}
      </View>

      <View style={{ gap: t.spacing.xs }}>
        <Text variant="label" tone="secondary">
          {tr('place.new.photos')}
        </Text>
        {photos.isPending ? <ActivityIndicator color={t.colors.primary} /> : null}
        {photos.data?.length === 0 ? <Text tone="secondary">{tr('admin.detail.noPhotos')}</Text> : null}
        {photos.data?.map((p) =>
          p.fullUrl ? (
            <Image key={p.id} source={{ uri: p.fullUrl }} style={{ width: '100%', aspectRatio: p.width / p.height, borderRadius: t.radius.card }} contentFit="cover" />
          ) : null,
        )}
      </View>

      {duplicates.data && duplicates.data.length > 0 ? (
        <View style={{ gap: t.spacing.xxs }}>
          <InlineMessage tone="danger" text={tr('admin.possibleDuplicates', { count: duplicates.data.length })} />
          {duplicates.data.map((d) => (
            <Text key={d.id} tone="secondary">
              • {tr('place.new.duplicateItem', { name: d.name, distance: formatDistance(d.distance_m, locale) })}
            </Text>
          ))}
        </View>
      ) : null}

      {!awaiting ? <InlineMessage tone="secondary" text={tr('admin.detail.notAwaiting')} /> : null}
      {awaiting && lockedByOther ? <InlineMessage tone="danger" text={tr('admin.lockedByOther')} /> : null}

      {awaiting && !lockedByOther ? (
        <View style={{ gap: t.spacing.sm }}>
          <TextField label={tr('admin.detail.feedbackLabel')} hint={tr('admin.detail.feedbackRequired')} value={feedback} onChangeText={setFeedback} multiline maxLength={1000} />
          {localError ? <InlineMessage tone="danger" text={tr(localError)} /> : null}
          {review.error ? <InlineMessage tone="danger" text={tr(errorKey(review.error))} /> : null}
          <Button label={tr('admin.detail.approve')} loading={review.isPending} onPress={() => act('approve')} />
          <Button label={tr('admin.detail.requestChanges')} variant="secondary" disabled={review.isPending} onPress={() => act('request_changes')} />
          <Button label={tr('admin.detail.reject')} variant="danger" disabled={review.isPending} onPress={() => act('reject')} />
        </View>
      ) : null}
    </Screen>
  );
}
