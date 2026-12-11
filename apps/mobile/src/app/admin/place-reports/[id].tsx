import { localeTag } from '../../../lib/i18n';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, Text } from '../../../components/ui';
import { PLACE_FOCUS_ZOOM, useMapFocus } from '../../../features/map/focusStore';
import { usePlaceDetail } from '../../../features/places/api';
import { usePlaceReport, useSetPlaceReportStatus } from '../../../features/places/interactions';
import { useUsernames } from '../../../features/submissions/api';
import { errorKey } from '../../../lib/errors';
import { useTheme } from '../../../theme';

export default function PlaceReportDetail() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const report = usePlaceReport(id);
  const place = usePlaceDetail(report.data?.place_id ?? null);
  const setStatus = useSetPlaceReportStatus();
  const focus = useMapFocus((s) => s.focus);
  const names = useUsernames(report.data?.reporter_id ? [report.data.reporter_id] : []);

  if (report.isPending) return <LoadingState />;
  const r = report.data;
  if (report.isError) return <ErrorState messageKey={errorKey(report.error)} onRetry={() => void report.refetch()} />;
  if (!r) return <ErrorState messageKey="place.notFound" />;
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium', timeStyle: 'short' });
  const p = place.data;

  return (
    <Screen>
      <Text variant="label" tone="secondary">
        {tr(`placeReport.reasons.${r.reason}`)} · {tr(`admin.feedbackDetail.status.${r.status}`)}
      </Text>
      <Text variant="heading">{r.place_name ?? '—'}</Text>
      <Text tone="secondary">
        {tr('admin.submittedBy', {
          user: r.reporter_id ? (names.data?.[r.reporter_id] ?? '…') : tr('admin.unknownUser'),
          date: fmt.format(new Date(r.created_at)),
        })}
      </Text>
      <Text tone={r.details ? 'primary' : 'secondary'}>{r.details ?? tr('admin.placeReports.noDetails')}</Text>
      {p ? (
        <Button
          label={tr('admin.placeReports.showOnMap')}
          variant="secondary"
          onPress={() => {
            focus({ center: [p.lng, p.lat], zoom: PLACE_FOCUS_ZOOM, placeId: p.id });
            router.navigate('/');
          }}
        />
      ) : place.isSuccess ? (
        <InlineMessage tone="secondary" text={tr('admin.placeReports.placeGone')} />
      ) : null}
      <Text variant="caption" tone="secondary">
        {tr('admin.placeReports.howTo')}
      </Text>
      {setStatus.error ? <InlineMessage tone="danger" text={tr(errorKey(setStatus.error))} /> : null}
      <View style={{ gap: t.spacing.sm }}>
        {r.status === 'open' ? (
          <>
            <Button label={tr('admin.feedbackDetail.resolve')} loading={setStatus.isPending} onPress={() => setStatus.mutate({ id: r.id, status: 'resolved' })} />
            <Button label={tr('admin.feedbackDetail.dismiss')} variant="secondary" disabled={setStatus.isPending} onPress={() => setStatus.mutate({ id: r.id, status: 'dismissed' })} />
          </>
        ) : (
          <Button label={tr('admin.feedbackDetail.reopen')} variant="secondary" loading={setStatus.isPending} onPress={() => setStatus.mutate({ id: r.id, status: 'open' })} />
        )}
      </View>
    </Screen>
  );
}
