import { useState } from 'react';
import { Empty, ErrorBox, Loading, StatusBadge } from '../components/ui';
import { errorMessage, useAnswerDataRequest, useDataRequests, useUsernames, type DataRequestRow, type DataRequestStatus } from '../lib/api';
import { dateTime, t } from '../lib/i18n';

const FILTERS: (DataRequestStatus | 'all')[] = ['open', 'answered', 'all'];

/** KVKK m.11 requests: oldest due date first; answer inline (the requester sees it in the app and gets a notification). */
export function DataRequests() {
  const [filter, setFilter] = useState<DataRequestStatus | 'all'>('open');
  const list = useDataRequests(filter);
  const names = useUsernames((list.data ?? []).map((r) => r.user_id));
  return (
    <>
      <h1>{t('web.nav.dataRequests')}</h1>
      <p className="muted">{t('web.dataRequests.intro')}</p>
      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
            {t(`web.dataRequests.${f}`)}
          </button>
        ))}
      </div>
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty /> : null}
      {list.data?.map((r) => <RequestCard key={r.id} r={r} username={names.data?.[r.user_id]} />)}
    </>
  );
}

function RequestCard({ r, username }: { r: DataRequestRow; username: string | undefined }) {
  const [answer, setAnswer] = useState('');
  const send = useAnswerDataRequest();
  const overdue = r.status === 'open' && new Date(r.due_at).getTime() < Date.now();
  return (
    <div className="card kv" style={{ marginBottom: 12 }}>
      <span className="muted">{t('web.fields.kind')}</span>
      <span>
        {t(`kvkk.requests.kinds.${r.kind}`)} <StatusBadge status={r.status === 'open' ? 'open' : 'resolved'} label={t(`web.dataRequests.${r.status}`)} />
      </span>
      <span className="muted">{t('web.fields.sender')}</span>
      <span>
        {username ?? '…'} · {dateTime.format(new Date(r.created_at))}
      </span>
      <span className="muted">{t('web.fields.date')}</span>
      <span className={overdue ? 'bad' : undefined}>
        {t(overdue ? 'web.dataRequests.overdue' : 'web.dataRequests.due', { date: dateTime.format(new Date(r.due_at)) })}
      </span>
      <span className="muted">{t('web.fields.details')}</span>
      <span style={{ whiteSpace: 'pre-wrap' }}>{r.details}</span>
      {r.answer ? (
        <>
          <span className="muted">{t('web.dataRequests.answer')}</span>
          <span style={{ whiteSpace: 'pre-wrap' }}>
            {r.answer}
            {r.answered_at ? ` (${dateTime.format(new Date(r.answered_at))})` : ''}
          </span>
        </>
      ) : null}
      {r.status === 'open' ? (
        <>
          <label className="muted" htmlFor={`ans-${r.id}`}>
            {t('web.dataRequests.answerLabel')}
          </label>
          <span>
            <textarea id={`ans-${r.id}`} rows={4} maxLength={4000} value={answer} onChange={(e) => setAnswer(e.target.value)} style={{ width: '100%' }} />
            {send.error ? <div className="alert bad">{errorMessage(send.error)}</div> : null}
            <button className="btn primary" disabled={send.isPending || answer.trim().length === 0} onClick={() => send.mutate({ id: r.id, answer: answer.trim() })}>
              {t('web.dataRequests.send')}
            </button>
          </span>
        </>
      ) : null}
    </div>
  );
}
