import { useState } from 'react';
import { Empty, ErrorBox, Loading, StatusBadge } from '../components/ui';
import { errorMessage, useContentReports, useModerate, type ContentReportRow } from '../lib/api';
import { dateTime, t } from '../lib/i18n';

const FILTERS = ['open', 'resolved', 'dismissed', 'all'] as const;

/** Reports about people, posts, comments and messages, with moderation actions (same RPCs as the app). */
export function ContentReports() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('open');
  const list = useContentReports(filter);
  return (
    <>
      <h1>{t('admin.contentReports.title')}</h1>
      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
            {t(`admin.contentReports.filters.${f}`)}
          </button>
        ))}
      </div>
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty /> : null}
      {(list.data ?? []).map((r) => (
        <ReportCard key={r.id} r={r} />
      ))}
    </>
  );
}

function ReportCard({ r }: { r: ContentReportRow }) {
  const moderate = useModerate();
  const [note, setNote] = useState('');
  const s = (k: string) => (typeof r.snapshot[k] === 'string' ? (r.snapshot[k] as string) : '');
  const content = r.target_kind === 'user' ? [s('display_name'), s('bio')].filter(Boolean).join(' — ') : [s('title'), s('body') || s('location_label')].filter(Boolean).join(' — ');
  const act = (action: string, days?: number) => {
    if (!window.confirm(t(`admin.contentReports.confirm.${action}`, { days: days ?? '' }))) return;
    moderate.mutate({ kind: 'resolve', id: r.id, action, ...(days ? { days } : {}), ...(note.trim() ? { note: note.trim() } : {}) });
  };
  return (
    <div className="card kv" style={{ marginBottom: 12 }}>
      <span className="muted">{t(`report.kinds.${r.target_kind}`)}</span>
      <span>
        <strong>{t(`report.reasons.${r.reason}`)}</strong> · <StatusBadge status={r.status} label={t(`admin.contentReports.filters.${r.status}`)} />
      </span>
      <span className="muted">@</span>
      <span>
        {r.target_username ?? '—'} · {t('admin.contentReports.by', { username: r.reporter_username ?? '—' })} · {dateTime.format(new Date(r.created_at))}
        {r.open_reports_on_user > 1 ? ` · ${t('admin.contentReports.openOnUser', { count: r.open_reports_on_user })}` : ''}
      </span>
      <span className="muted">{t('web.fields.content')}</span>
      <span style={{ whiteSpace: 'pre-wrap' }}>{content || (s('photo_path') ? t('chat.previewPhoto') : '—')}</span>
      {r.details ? (<><span className="muted">{t('web.fields.details')}</span><span style={{ whiteSpace: 'pre-wrap' }}>{r.details}</span></>) : null}
      {r.target_suspended ? <><span /><span className="alert bad">{t('admin.contentReports.suspended')}</span></> : null}
      {r.target_restricted_until ? <><span /><span className="alert bad">{t('admin.contentReports.restrictedUntil', { date: dateTime.format(new Date(r.target_restricted_until)) })}</span></> : null}
      {r.status !== 'open' ? (
        <><span className="muted">{t('web.fields.result')}</span><span>{r.action ? t(`admin.contentReports.actions.${r.action}`) : '—'}{r.admin_note ? ` · ${r.admin_note}` : ''}</span></>
      ) : (
        <>
          <span className="muted">{t('admin.contentReports.note')}</span>
          <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder={t('admin.contentReports.noteHint')} />
          <span />
          <div className="row">
            {r.target_kind !== 'user' ? <button className="btn secondary" disabled={moderate.isPending} onClick={() => act('hide')}>{t('admin.contentReports.actions.hide')}</button> : null}
            <button className="btn secondary" disabled={moderate.isPending} onClick={() => act('warn')}>{t('admin.contentReports.actions.warn')}</button>
            {[1, 7, 30].map((d) => (
              <button key={d} className="btn secondary" disabled={moderate.isPending} onClick={() => act('restrict', d)}>{t('admin.contentReports.restrictDays', { days: d })}</button>
            ))}
            <button className="btn danger" disabled={moderate.isPending} onClick={() => act('suspend')}>{t('admin.contentReports.actions.suspend')}</button>
            <button className="btn ghost" disabled={moderate.isPending} onClick={() => act('dismiss')}>{t('admin.contentReports.actions.dismiss')}</button>
          </div>
        </>
      )}
      {r.target_user_id && (r.target_suspended || r.target_restricted_until) ? (
        <><span /><div className="row"><button className="btn secondary" disabled={moderate.isPending} onClick={() => r.target_user_id && moderate.mutate({ kind: 'reinstate', userId: r.target_user_id })}>{t('admin.contentReports.reinstate')}</button></div></>
      ) : null}
      {moderate.error ? <><span /><div className="alert bad">{errorMessage(moderate.error)}</div></> : null}
    </div>
  );
}
