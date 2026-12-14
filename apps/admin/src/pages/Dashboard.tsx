import { useApprovedCount, useFeedbackList, usePendingPhotos, usePendingVideos, usePlaceReports, useStorageUsage, useSubmissions } from '../lib/api';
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
  const approved = useApprovedCount();
  const photos = usePendingPhotos();
  const feedback = useFeedbackList('open');
  const reports = usePlaceReports('open');
  const videos = usePendingVideos();
  const storage = useStorageUsage();
  const totalMb = (storage.data ?? []).reduce((a, r) => a + Number(r.megabytes), 0);
  return (
    <>
      <h1>{t('web.dashboard.title')}</h1>
      <div className="grid stats">
        <Stat label={t('admin.pending')} value={pending.data?.length} to="/submissions" />
        <Stat label={t('admin.changes')} value={changes.data?.length} to="/submissions?status=changes" />
        <Stat label={t('web.nav.approved')} value={approved.data} to="/submissions?status=approved" />
        <Stat label={t('admin.photosPending')} value={photos.data?.length} to="/photos" />
        <Stat label={t('admin.videos.title')} value={videos.data?.length} to="/videos" />
        <Stat label={t('admin.placeReports.open')} value={reports.data?.length} to="/reports" />
        <Stat label={t('admin.feedbackOpen')} value={feedback.data?.length} to="/feedback" />
      </div>
      {storage.data ? (
        <div className={`card ${totalMb > 800 ? 'alert bad' : ''}`} style={{ marginTop: 16 }}>
          <strong>{t('web.dashboard.storage', { mb: totalMb.toFixed(1) })}</strong>
          <table>
            <tbody>
              {storage.data.map((r) => (
                <tr key={r.bucket}>
                  <td>{r.bucket}</td>
                  <td>{r.objects}</td>
                  <td>{Number(r.megabytes).toFixed(1)} MB</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
