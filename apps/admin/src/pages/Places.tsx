import { useState, type FormEvent } from 'react';
import { CategoryDot, Empty, ErrorBox, Loading, StatusBadge } from '../components/ui';
import { errorMessage, useFindPlaces, useMergePlace, usePlaceDuplicates, type AdminPlaceRow } from '../lib/api';
import { t } from '../lib/i18n';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Find a place and merge it into another one (the merged place is archived, not deleted). */
export function Places() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const list = useFindPlaces(query);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setQuery(text.trim());
  };
  return (
    <>
      <h1>{t('web.places.title')}</h1>
      <form className="row" onSubmit={submit} style={{ marginBottom: 12 }}>
        <input aria-label={t('web.common.search')} value={text} maxLength={120} onChange={(e) => setText(e.target.value)} placeholder={t('web.places.searchHint')} />
        <button className="btn secondary" type="submit">
          {t('web.common.search')}
        </button>
      </form>
      <p className="muted small">{t('web.places.explain')}</p>
      {query.length >= 2 && list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty /> : null}
      {(list.data ?? []).map((p) => (
        <PlaceCard key={p.id} p={p} />
      ))}
    </>
  );
}

function PlaceCard({ p }: { p: AdminPlaceRow }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card kv" style={{ marginBottom: 12 }}>
      <span>
        <CategoryDot subcategory={p.subcategory} />
      </span>
      <span>
        <strong>{p.name}</strong> · {t(`subcategories.${p.subcategory}`)} ·{' '}
        <StatusBadge status={p.status === 'published' ? 'approved' : 'archived'} label={t(`web.places.status.${p.status}`)} />
      </span>
      <span className="muted">{t('web.places.id')}</span>
      <span className="small">
        <code>{p.id}</code>
      </span>
      <span />
      <span className="muted">{t('web.places.counts', { reviews: p.reviews, saves: p.saves, photos: p.photos })}</span>
      {p.merged_into_id ? (
        <>
          <span />
          <span>{t('web.places.mergedInto', { id: p.merged_into_id })}</span>
        </>
      ) : null}
      {p.status === 'published' || p.status === 'hidden' ? (
        <>
          <span />
          <div>
            {open ? (
              <MergeBox p={p} />
            ) : (
              <button className="btn secondary" onClick={() => setOpen(true)}>
                {t('web.places.candidates')}
              </button>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

function MergeBox({ p }: { p: AdminPlaceRow }) {
  const dupes = usePlaceDuplicates(p);
  const merge = useMergePlace();
  const [target, setTarget] = useState('');
  const [note, setNote] = useState('');
  const run = (id: string, name: string) => {
    if (!window.confirm(t('web.places.confirmMerge', { source: p.name, target: name }))) return;
    merge.mutate({ source: p.id, target: id, note: note.trim() });
  };
  if (merge.data) {
    const d = merge.data;
    return (
      <div className="alert ok">
        {t('web.places.merged', { saved: d.saved ?? 0, visited: d.visited ?? 0, reviews: d.reviews ?? 0, photos: d.photos ?? 0, route_stops: d.route_stops ?? 0, messages: d.messages ?? 0 })}
      </div>
    );
  }
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <strong>{t('web.places.candidates')}</strong>
      {dupes.isPending ? <Loading /> : null}
      {dupes.isError ? <ErrorBox message={errorMessage(dupes.error)} /> : null}
      {dupes.data && dupes.data.length === 0 ? <p className="muted small">{t('web.places.noCandidates')}</p> : null}
      {(dupes.data ?? []).map((d) => (
        <div key={d.id} className="row">
          <span>
            <CategoryDot subcategory={d.subcategory} /> {d.name} · {t('web.places.distance', { m: d.distance_m })}
          </span>
          <button className="btn danger" disabled={merge.isPending} onClick={() => run(d.id, d.name)}>
            {t('web.places.mergeInto')}
          </button>
        </div>
      ))}
      <div className="row">
        <input aria-label={t('web.places.targetId')} value={target} onChange={(e) => setTarget(e.target.value.trim())} placeholder={t('web.places.targetId')} />
        <button className="btn danger" disabled={merge.isPending || !UUID.test(target) || target === p.id} onClick={() => run(target, target)}>
          {t('web.places.mergeInto')}
        </button>
      </div>
      <input aria-label={t('web.common.note')} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder={t('web.common.note')} />
      {merge.error ? <div className="alert bad">{errorMessage(merge.error)}</div> : null}
    </div>
  );
}
