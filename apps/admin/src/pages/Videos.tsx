import { useState } from 'react';
import { Empty, ErrorBox, Loading } from '../components/ui';
import { errorMessage, usePendingVideos, useReviewVideo, useVideoSignedUrl, type PendingVideoPost } from '../lib/api';
import { dateTime, t } from '../lib/i18n';

/** Posts with a short video waiting for review (owner decision: videos are published only after approval). */
export function Videos() {
  const list = usePendingVideos();
  return (
    <>
      <h1>{t('admin.videos.title')}</h1>
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty>{t('admin.queueEmpty')}</Empty> : null}
      <div className="grid">
        {(list.data ?? []).map((p) => (
          <VideoReview key={p.id} post={p} />
        ))}
      </div>
    </>
  );
}

function VideoReview({ post }: { post: PendingVideoPost }) {
  const url = useVideoSignedUrl(post.videoPath);
  const review = useReviewVideo();
  const [reason, setReason] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  return (
    <div className="card kv">
      <span className="muted">{t('web.fields.sharer')}</span>
      <span>
        {post.author_name} (@{post.author_username}) · {dateTime.format(new Date(post.created_at))}
      </span>
      {post.title ? (
        <>
          <span className="muted">{t('web.fields.title')}</span>
          <span>{post.title}</span>
        </>
      ) : null}
      <span className="muted">{t('web.fields.text')}</span>
      <span style={{ whiteSpace: 'pre-wrap' }}>{post.body || '—'}</span>
      <span className="muted">{t('web.fields.video')}</span>
      <span>{url.data ? <video src={url.data} controls preload="metadata" style={{ maxWidth: '100%', maxHeight: 480, borderRadius: 10 }} /> : url.isError ? errorMessage(url.error) : <Loading />}</span>
      <span className="muted">{t('admin.videos.reason')}</span>
      <span>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={2} style={{ width: '100%' }} />
      </span>
      <span />
      <span className="row">
        <button className="btn primary" disabled={review.isPending} onClick={() => review.mutate({ id: post.id, approve: true })}>
          {t('admin.videos.approve')}
        </button>
        <button
          className="btn secondary"
          disabled={review.isPending}
          onClick={() => {
            if (reason.trim().length < 3) {
              setLocalError(t('admin.videos.reasonRequired'));
              return;
            }
            setLocalError(null);
            review.mutate({ id: post.id, approve: false, reason: reason.trim() });
          }}
        >
          {t('admin.videos.reject')}
        </button>
      </span>
      {localError || review.error ? (
        <>
          <span />
          <span className="alert bad">{localError ?? errorMessage(review.error)}</span>
        </>
      ) : null}
    </div>
  );
}
