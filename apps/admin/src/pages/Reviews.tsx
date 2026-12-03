import { useState, type FormEvent } from 'react';
import { Empty, ErrorBox, Loading, StatusBadge } from '../components/ui';
import { errorMessage, useAdminReviews, useSetReviewStatus, type AdminReviewRow } from '../lib/api';
import { dateTime, t } from '../lib/i18n';

const FILTERS = ['all', 'published', 'hidden'] as const;

/** Place reviews: search, hide (kept, not deleted) or publish again. */
export function Reviews() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const list = useAdminReviews(filter, query);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setQuery(text.trim());
  };
  return (
    <>
      <h1>{t('web.reviews.title')}</h1>
      <form className="row" onSubmit={submit} style={{ marginBottom: 12 }}>
        <input aria-label={t('web.common.search')} value={text} maxLength={80} onChange={(e) => setText(e.target.value)} placeholder={t('web.reviews.searchHint')} />
        <button className="btn secondary" type="submit">
          {t('web.common.search')}
        </button>
      </form>
      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
            {t(`web.reviews.filters.${f}`)}
          </button>
        ))}
      </div>
      <p className="muted small">{t('web.reviews.note')}</p>
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty /> : null}
      {(list.data ?? []).map((r) => (
        <ReviewCard key={r.id} r={r} />
      ))}
    </>
  );
}

function ReviewCard({ r }: { r: AdminReviewRow }) {
  const set = useSetReviewStatus();
  const [note, setNote] = useState('');
  const hidden = r.status === 'hidden';
  const toggle = () => {
    if (!window.confirm(t(hidden ? 'web.reviews.confirmPublish' : 'web.reviews.confirmHide'))) return;
    set.mutate({ id: r.id, status: hidden ? 'published' : 'hidden', note: note.trim() });
  };
  return (
    <div className="card kv" style={{ marginBottom: 12 }}>
      <span className="muted">{'★'.repeat(r.rating)}</span>
      <span>
        <strong>{r.place_name}</strong> · @{r.username ?? '—'}
        {r.is_anonymous ? ` (${t('web.reviews.anonymous')})` : ''} · {dateTime.format(new Date(r.updated_at))} ·{' '}
        <StatusBadge status={hidden ? 'rejected' : 'approved'} label={t(hidden ? 'web.reviews.hidden' : 'web.reviews.published')} />
      </span>
      <span />
      <span style={{ whiteSpace: 'pre-wrap' }}>{r.body || '—'}</span>
      <span className="muted">{t('web.common.note')}</span>
      <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
      <span />
      <div className="row">
        <button className={hidden ? 'btn secondary' : 'btn danger'} disabled={set.isPending} onClick={toggle}>
          {t(hidden ? 'web.reviews.publish' : 'web.reviews.hide')}
        </button>
      </div>
      {set.error ? (
        <>
          <span />
          <div className="alert bad">{errorMessage(set.error)}</div>
        </>
      ) : null}
    </div>
  );
}
