import { useState } from 'react';
import { BackLink, Empty, ErrorBox, Loading, StatusBadge } from '../components/ui';
import { errorMessage, useFeedback, useFeedbackList, useScreenshotUrl, useSetFeedbackStatus, useUsernames, type FeedbackStatus } from '../lib/api';
import { dateTime, t } from '../lib/i18n';
import { go } from '../lib/router';

const FILTERS: (FeedbackStatus | 'all')[] = ['open', 'resolved', 'dismissed', 'all'];
const label = (f: FeedbackStatus | 'all') => (f === 'all' ? t('admin.feedbackAll') : t(`admin.feedbackDetail.status.${f}`));

export function FeedbackList() {
  const [filter, setFilter] = useState<FeedbackStatus | 'all'>('open');
  const list = useFeedbackList(filter);
  const names = useUsernames((list.data ?? []).map((f) => f.reporter_id));
  return (
    <>
      <h1>{t('web.nav.feedback')}</h1>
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
              <tr><th>{t('web.fields.kind')}</th><th>{t('web.fields.details')}</th><th>{t('web.fields.sender')}</th><th>{t('web.fields.date')}</th><th>{t('web.fields.status')}</th></tr>
            </thead>
            <tbody>
              {list.data.map((f) => (
                <tr key={f.id} className="clickable" tabIndex={0} onClick={() => go(`/feedback/${f.id}`)} onKeyDown={(e) => e.key === 'Enter' && go(`/feedback/${f.id}`)}>
                  <td>{t(`feedback.kinds.${f.kind}`)}{f.screenshot_path ? ' 📎' : ''}</td>
                  <td>{f.description.length > 120 ? `${f.description.slice(0, 120)}…` : f.description}</td>
                  <td>{f.reporter_id ? (names.data?.[f.reporter_id] ?? '…') : t('admin.unknownUser')}</td>
                  <td>{dateTime.format(new Date(f.created_at))}</td>
                  <td><StatusBadge status={f.status} label={label(f.status)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}

export function FeedbackDetail({ id }: { id: string }) {
  const fb = useFeedback(id);
  const f = fb.data;
  const shot = useScreenshotUrl(f?.screenshot_path);
  const names = useUsernames([f?.reporter_id]);
  const setStatus = useSetFeedbackStatus();
  if (fb.isPending) return <Loading />;
  if (fb.isError) return <ErrorBox message={errorMessage(fb.error)} />;
  if (!f) return <Empty />;
  return (
    <>
      <BackLink to="/feedback" />
      <h1>{t(`feedback.kinds.${f.kind}`)}</h1>
      <div className="grid">
        <div className="card kv">
          <span className="muted">{t('web.fields.status')}</span><span><StatusBadge status={f.status} label={label(f.status)} /></span>
          <span className="muted">{t('web.fields.sender')}</span><span>{f.reporter_id ? (names.data?.[f.reporter_id] ?? '…') : t('admin.unknownUser')} · {dateTime.format(new Date(f.created_at))}</span>
          <span className="muted">{t('web.fields.details')}</span><span style={{ whiteSpace: 'pre-wrap' }}>{f.description}</span>
          <span className="muted">{t('web.fields.device')}</span><span>{f.device_model ?? '-'} · {f.platform ?? '-'} {f.os_version ?? ''} · {t('web.fields.version', { v: f.app_version ?? '-' })}</span>
        </div>
        {f.screenshot_path ? (shot.data ? <img className="full-img" src={shot.data} alt={t('web.fields.screenshot')} /> : shot.isError ? <ErrorBox message={errorMessage(shot.error)} /> : <Loading />) : null}
        {setStatus.error ? <div className="alert bad">{errorMessage(setStatus.error)}</div> : null}
        <div className="row">
          {f.status === 'open' ? (
            <>
              <button className="btn primary" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: f.id, status: 'resolved' })}>{t('admin.feedbackDetail.resolve')}</button>
              <button className="btn secondary" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: f.id, status: 'dismissed' })}>{t('admin.feedbackDetail.dismiss')}</button>
            </>
          ) : (
            <button className="btn secondary" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: f.id, status: 'open' })}>{t('admin.feedbackDetail.reopen')}</button>
          )}
        </div>
      </div>
    </>
  );
}
