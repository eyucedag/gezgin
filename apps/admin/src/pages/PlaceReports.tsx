import { lazy, Suspense, useState } from 'react';
import { BackLink, Empty, ErrorBox, Loading, StatusBadge } from '../components/ui';
import {
  errorMessage,
  usePlaceReport,
  usePlaceReports,
  usePlaceSummary,
  useSetPlaceReportStatus,
  useUsernames,
  type PlaceReportStatus,
} from '../lib/api';
import { dateTime, t } from '../lib/i18n';
import { go } from '../lib/router';

const MiniMap = lazy(() => import('../components/MiniMap').then((m) => ({ default: m.MiniMap })));

const FILTERS: (PlaceReportStatus | 'all')[] = ['open', 'resolved', 'dismissed', 'all'];
const label = (f: PlaceReportStatus | 'all') => (f === 'all' ? t('admin.placeReports.all') : t(`admin.feedbackDetail.status.${f}`));

export function PlaceReportList() {
  const [filter, setFilter] = useState<PlaceReportStatus | 'all'>('open');
  const list = usePlaceReports(filter);
  const names = useUsernames((list.data ?? []).map((r) => r.reporter_id));
  return (
    <>
      <h1>{t('admin.placeReports.title')}</h1>
      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{label(f)}</button>
        ))}
      </div>
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty /> : null}
      {list.data && list.data.length > 0 ? (
        <div className="card">
          <table>
            <thead>
              <tr><th>{t('web.fields.place')}</th><th>{t('web.fields.reason')}</th><th>{t('web.fields.details')}</th><th>{t('web.fields.reporter')}</th><th>{t('web.fields.date')}</th><th>{t('web.fields.status')}</th></tr>
            </thead>
            <tbody>
              {list.data.map((r) => (
                <tr key={r.id} className="clickable" tabIndex={0} onClick={() => go(`/report/${r.id}`)} onKeyDown={(e) => e.key === 'Enter' && go(`/report/${r.id}`)}>
                  <td>{r.place_name ?? '—'}</td>
                  <td>{t(`placeReport.reasons.${r.reason}`)}</td>
                  <td>{r.details ? (r.details.length > 120 ? `${r.details.slice(0, 120)}…` : r.details) : '—'}</td>
                  <td>{r.reporter_id ? (names.data?.[r.reporter_id] ?? '…') : t('admin.unknownUser')}</td>
                  <td>{dateTime.format(new Date(r.created_at))}</td>
                  <td><StatusBadge status={r.status} label={label(r.status)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}

export function PlaceReportDetail({ id }: { id: string }) {
  const report = usePlaceReport(id);
  const r = report.data;
  const place = usePlaceSummary(r?.place_id);
  const names = useUsernames([r?.reporter_id]);
  const setStatus = useSetPlaceReportStatus();
  if (report.isPending) return <Loading />;
  if (report.isError) return <ErrorBox message={errorMessage(report.error)} />;
  if (!r) return <Empty />;
  return (
    <>
      <BackLink to="/reports" />
      <h1>{r.place_name ?? '—'}</h1>
      <div className="grid">
        <div className="card kv">
          <span className="muted">{t('web.fields.status')}</span><span><StatusBadge status={r.status} label={label(r.status)} /></span>
          <span className="muted">{t('web.fields.reason')}</span><span>{t(`placeReport.reasons.${r.reason}`)}</span>
          <span className="muted">{t('web.fields.reporter')}</span><span>{r.reporter_id ? (names.data?.[r.reporter_id] ?? '…') : t('admin.unknownUser')} · {dateTime.format(new Date(r.created_at))}</span>
          <span className="muted">{t('web.fields.details')}</span><span style={{ whiteSpace: 'pre-wrap' }}>{r.details ?? t('admin.placeReports.noDetails')}</span>
          {place.data ? (<><span className="muted">{t('web.fields.placeDescription')}</span><span style={{ whiteSpace: 'pre-wrap' }}>{place.data.description || '—'}</span></>) : null}
        </div>
        {place.data ? (
          <Suspense fallback={<Loading />}>
            <MiniMap lng={place.data.lng} lat={place.data.lat} subcategory={place.data.subcategory} />
          </Suspense>
        ) : place.isSuccess ? (
          <div className="alert">{t('admin.placeReports.placeGone')}</div>
        ) : null}
        <p className="muted">{t('admin.placeReports.howTo')}</p>
        {setStatus.error ? <div className="alert bad">{errorMessage(setStatus.error)}</div> : null}
        <div className="row">
          {r.status === 'open' ? (
            <>
              <button className="btn primary" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: r.id, status: 'resolved' })}>{t('admin.feedbackDetail.resolve')}</button>
              <button className="btn secondary" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: r.id, status: 'dismissed' })}>{t('admin.feedbackDetail.dismiss')}</button>
            </>
          ) : (
            <button className="btn secondary" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: r.id, status: 'open' })}>{t('admin.feedbackDetail.reopen')}</button>
          )}
        </div>
      </div>
    </>
  );
}
