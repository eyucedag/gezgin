import { localeTag } from '../../../lib/i18n';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { Button, InlineMessage, LoadingState, Screen, Text } from '../../../components/ui';
import { useFeedback, useScreenshotUrl, useSetFeedbackStatus } from '../../../features/feedback/api';
import { useUsernames } from '../../../features/submissions/api';
import { errorKey } from '../../../lib/errors';
import { useTheme } from '../../../theme';

export default function FeedbackDetail() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const fb = useFeedback(id);
  const shot = useScreenshotUrl(fb.data?.screenshot_path ?? null);
  const setStatus = useSetFeedbackStatus();
  const names = useUsernames(fb.data?.reporter_id ? [fb.data.reporter_id] : []);

  if (fb.isPending) return <LoadingState />;
  const f = fb.data;
  if (!f) return <InlineMessage tone="danger" text={tr('place.notFound')} />;
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <Screen>
      <Text variant="label" tone="secondary">
        {tr(`feedback.kinds.${f.kind}`)} · {tr(`admin.feedbackDetail.status.${f.status}`)}
      </Text>
      <Text tone="secondary">
        {tr('admin.submittedBy', {
          user: f.reporter_id ? (names.data?.[f.reporter_id] ?? '…') : tr('admin.unknownUser'),
          date: fmt.format(new Date(f.created_at)),
        })}
      </Text>
      <Text>{f.description}</Text>
      <Text variant="caption" tone="secondary">
        {tr('admin.feedbackDetail.device', { device: f.device_model ?? '-', platform: f.platform ?? '-', os: f.os_version ?? '', version: f.app_version ?? '-' })}
      </Text>
      {f.screenshot_path ? (
        shot.data ? (
          <Image source={{ uri: shot.data }} style={{ width: '100%', height: 420, borderRadius: t.radius.card }} contentFit="contain" />
        ) : shot.isError ? (
          <InlineMessage tone="danger" text={tr(errorKey(shot.error))} />
        ) : (
          <ActivityIndicator color={t.colors.primary} />
        )
      ) : null}
      {setStatus.error ? <InlineMessage tone="danger" text={tr(errorKey(setStatus.error))} /> : null}
      <View style={{ gap: t.spacing.sm }}>
        {f.status === 'open' ? (
          <>
            <Button label={tr('admin.feedbackDetail.resolve')} loading={setStatus.isPending} onPress={() => setStatus.mutate({ id: f.id, status: 'resolved' })} />
            <Button label={tr('admin.feedbackDetail.dismiss')} variant="secondary" disabled={setStatus.isPending} onPress={() => setStatus.mutate({ id: f.id, status: 'dismissed' })} />
          </>
        ) : (
          <Button label={tr('admin.feedbackDetail.reopen')} variant="secondary" loading={setStatus.isPending} onPress={() => setStatus.mutate({ id: f.id, status: 'open' })} />
        )}
      </View>
    </Screen>
  );
}
