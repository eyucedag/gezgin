import { useState } from 'react';
import { BackLink, Empty, ErrorBox, Loading } from '../components/ui';
import { errorMessage, usePendingPhotos, usePhoto, usePlaceNames, useReviewPhoto, useUsernames } from '../lib/api';
import { dateTime, t } from '../lib/i18n';
import { go } from '../lib/router';

export function Photos() {
  const list = usePendingPhotos();
  const places = usePlaceNames((list.data ?? []).map((p) => p.place_id));
  return (
    <>
      <h1>{t('admin.photosPending')}</h1>
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty>{t('admin.queueEmpty')}</Empty> : null}
      <div className="photo-grid">
        {(list.data ?? []).map((p) => (
          <button key={p.id} onClick={() => go(`/photo/${p.id}`)} aria-label={(p.place_id ? places.data?.[p.place_id] : null) ?? t('photos.open')}>
            {p.thumbUrl ? <img src={p.thumbUrl} alt="" loading="lazy" /> : null}
          </button>
        ))}
      </div>
    </>
  );
}

export function PhotoDetail({ id }: { id: string }) {
  const photo = usePhoto(id);
  const p = photo.data;
  const names = useUsernames([p?.uploader_id]);
  const places = usePlaceNames([p?.place_id]);
  const review = useReviewPhoto();
  const [reason, setReason] = useState('');
  const [local, setLocal] = useState<string | null>(null);

  if (photo.isPending) return <Loading />;
  if (photo.isError) return <ErrorBox message={errorMessage(photo.error)} />;
  if (!p) return <Empty />;

  const decide = (approve: boolean) => {
    setLocal(null);
    if (!approve && reason.trim().length < 3) return setLocal(t('admin.photoDetail.reasonRequired'));
    review.mutate({ id: p.id, approve, reason: reason.trim() }, { onSuccess: () => go('/photos') });
  };

  return (
    <>
      <BackLink to="/photos" />
      <h1>{t('admin.photoDetail.place', { name: (p.place_id ? places.data?.[p.place_id] : null) ?? '…' })}</h1>
      <div className="grid">
        {p.fullUrl ? <img className="full-img" src={p.fullUrl} alt={p.caption ?? ''} /> : null}
        <div className="card kv">
          <span className="muted">{t('web.fields.uploader')}</span><span>{p.uploader_id ? (names.data?.[p.uploader_id] ?? '…') : t('admin.unknownUser')} · {dateTime.format(new Date(p.created_at))}</span>
          <span className="muted">{t('web.fields.details')}</span><span>{p.caption ?? '—'}</span>
          <span className="muted">{t('web.fields.declaration')}</span><span>{t('admin.photoDetail.stayed')}</span>
          <span className="muted">{t('web.fields.size')}</span><span>{p.width} × {p.height}</span>
        </div>
        {p.status !== 'pending' ? (
          <div className="alert">{t('admin.photoDetail.notAwaiting')}</div>
        ) : (
          <div className="card grid">
            <div className="field">
              <label htmlFor="reason">{t('admin.photoDetail.reasonLabel')}</label>
              <input id="reason" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            {local ? <div className="alert bad">{local}</div> : null}
            {review.error ? <div className="alert bad">{errorMessage(review.error)}</div> : null}
            <div className="row">
              <button className="btn primary" disabled={review.isPending} onClick={() => decide(true)}>{t('admin.photoDetail.approve')}</button>
              <button className="btn danger" disabled={review.isPending} onClick={() => decide(false)}>{t('admin.photoDetail.reject')}</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
