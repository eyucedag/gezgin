import { useState } from 'react';
import { Empty, ErrorBox, Loading, StatusBadge } from '../components/ui';
import { errorMessage, useReviewVerification, useVerificationRequests, type VerificationRow, type VerificationStats } from '../lib/api';
import { dateTime, t } from '../lib/i18n';

const FILTERS = ['pending', 'approved', 'rejected', 'all'] as const;

/** "Doğrulanmış gezgin" applications (activity threshold + moderator decision). */
export function Verifications() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('pending');
  const list = useVerificationRequests(filter);
  return (
    <>
      <h1>{t('web.verifications.title')}</h1>
      <div className="tabs" role="tablist">
        {FILTERS.map((f) => (
          <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
            {t(`web.verifications.filters.${f}`)}
          </button>
        ))}
      </div>
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty /> : null}
      {(list.data ?? []).map((r) => (
        <VerificationCard key={r.id} r={r} />
      ))}
    </>
  );
}

const stats = (s: VerificationStats) => t('web.verifications.stats', { days: s.account_days ?? 0, places: s.approved_places ?? 0, reviews: s.reviews ?? 0 });

function VerificationCard({ r }: { r: VerificationRow }) {
  const review = useReviewVerification();
  const [note, setNote] = useState('');
  const decide = (approve: boolean) => {
    if (!window.confirm(t(approve ? 'web.verifications.confirmApprove' : 'web.verifications.confirmReject', { username: r.username }))) return;
    review.mutate({ id: r.id, approve, note: note.trim() });
  };
  return (
    <div className="card kv" style={{ marginBottom: 12 }}>
      <span className="muted">@</span>
      <span>
        <strong>{r.display_name}</strong> @{r.username} · <StatusBadge status={r.status} label={t(`web.verifications.filters.${r.status}`)} /> ·{' '}
        {t('web.verifications.applied', { date: dateTime.format(new Date(r.created_at)) })}
      </span>
      <span className="muted">{t('web.verifications.then')}</span>
      <span>{stats(r.stats_then)}</span>
      <span className="muted">{t('web.verifications.now')}</span>
      <span>
        {stats(r.stats_now)}
        <br />
        <span className="muted small">
          {t('web.verifications.thresholds', { days: r.stats_now.min_days ?? 0, places: r.stats_now.min_places ?? 0, reviews: r.stats_now.min_reviews ?? 0 })}
        </span>
      </span>
      {r.note ? (
        <>
          <span className="muted">{t('web.verifications.userNote')}</span>
          <span style={{ whiteSpace: 'pre-wrap' }}>{r.note}</span>
        </>
      ) : null}
      {r.status === 'pending' ? (
        <>
          <span className="muted">{t('web.verifications.reviewerNote')}</span>
          <input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder={t('web.verifications.rejectHint')} />
          <span />
          <div className="row">
            <button className="btn primary" disabled={review.isPending} onClick={() => decide(true)}>
              {t('web.verifications.approve')}
            </button>
            <button className="btn danger" disabled={review.isPending} onClick={() => decide(false)}>
              {t('web.verifications.reject')}
            </button>
          </div>
        </>
      ) : r.reviewer_note ? (
        <>
          <span className="muted">{t('web.verifications.reviewerNote')}</span>
          <span>{r.reviewer_note}</span>
        </>
      ) : null}
      {review.error ? (
        <>
          <span />
          <div className="alert bad">{errorMessage(review.error)}</div>
        </>
      ) : null}
    </div>
  );
}
