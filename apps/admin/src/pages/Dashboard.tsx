import { useFeedbackList, usePendingPhotos, usePlaceReports, useSubmissions } from '../lib/api';
import { t } from '../lib/i18n';

function Stat({ label, value, to }: { label: string; value: number | undefined; to: string }) {
  return (
    <a className="card stat" href={`#${to}`}>
      <span className="num">{value ?? '…'}</span>
      <span>{label}</span>
    </a>
  );
}

export function Dashboard() {
  const pending = useSubmissions(['pending_review', 'in_review']);
  const changes = useSubmissions(['changes_requested']);
  const photos = usePendingPhotos();
  const feedback = useFeedbackList('open');
  const reports = usePlaceReports('open');
  return (
    <>
      <h1>{t('web.dashboard.title')}</h1>
      <div className="grid stats">
        <Stat label={t('admin.pending')} value={pending.data?.length} to="/submissions" />
        <Stat label={t('admin.changes')} value={changes.data?.length} to="/submissions?status=changes" />
        <Stat label={t('admin.photosPending')} value={photos.data?.length} to="/photos" />
        <Stat label={t('admin.placeReports.open')} value={reports.data?.length} to="/reports" />
        <Stat label={t('admin.feedbackOpen')} value={feedback.data?.length} to="/feedback" />
      </div>
    </>
  );
}
