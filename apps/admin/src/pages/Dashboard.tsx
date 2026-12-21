import {
  useApprovedCount,
  useContentReports,
  useDataRequests,
  useFeedbackList,
  usePendingPhotos,
  usePendingVideos,
  usePlaceReports,
  useStorageUsage,
  useSubmissions,
  useVerificationRequests,
} from '../lib/api';
import { t } from '../lib/i18n';

function Stat({ label, value, to }: { label: string; value: number | undefined; to: string }) {
  return (
    <a className={`card stat${value === 0 ? ' zero' : ''}`} href={`#${to}`}>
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
  const contentReports = useContentReports('open');
  const verifications = useVerificationRequests('pending');
  const dataRequests = useDataRequests('open');
  const storage = useStorageUsage();
  const totalMb = (storage.data ?? []).reduce((a, r) => a + Number(r.megabytes), 0);

  // Same split as the side menu: no submitter = bulk import.
  const count = (rows: { submitter_id: string | null }[] | undefined, bulk: boolean) => rows?.filter((x) => !x.submitter_id === bulk).length;
  const work: { label: string; value: number | undefined; to: string }[] = [
    { label: t('web.nav.bulk'), value: count(pending.data, true), to: '/submissions?status=bulk' },
    { label: t('web.nav.bulkChanges'), value: count(changes.data, true), to: '/submissions?status=bulkchanges' },
    { label: t('web.nav.submissions'), value: count(pending.data, false), to: '/submissions' },
    { label: t('web.nav.changes'), value: count(changes.data, false), to: '/submissions?status=changes' },
    { label: t('web.nav.photos'), value: photos.data?.length, to: '/photos' },
    { label: t('web.nav.videos'), value: videos.data?.length, to: '/videos' },
    { label: t('admin.contentReports.title'), value: contentReports.data?.length, to: '/content-reports' },
    { label: t('web.nav.reports'), value: reports.data?.length, to: '/reports' },
    { label: t('web.nav.feedback'), value: feedback.data?.length, to: '/feedback' },
    { label: t('web.nav.verifications'), value: verifications.data?.length, to: '/verifications' },
    { label: t('web.nav.dataRequests'), value: dataRequests.data?.length, to: '/data-requests' },
  ];
  const allLoaded = work.every((w) => w.value !== undefined);
  const allClear = allLoaded && work.every((w) => w.value === 0);
  return (
    <>
      <h1>{t('web.dashboard.title')}</h1>
      <h2>{t('web.dashboard.pendingWork')}</h2>
      {allClear ? <p className="muted">{t('web.dashboard.allClear')}</p> : null}
      <div className="grid stats">
        {work.map((w) => (
          <Stat key={w.to} {...w} />
        ))}
      </div>
      <h2>{t('web.dashboard.overall')}</h2>
      <div className="grid stats">
        <Stat label={t('web.nav.approved')} value={approved.data} to="/submissions?status=approved" />
      </div>
      {storage.data ? (
        <>
          <h2>{t('web.dashboard.system')}</h2>
          <div className={`card ${totalMb > 800 ? 'alert bad' : ''}`}>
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
        </>
      ) : null}
    </>
  );
}
