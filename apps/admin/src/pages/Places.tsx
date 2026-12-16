import { useState, type FormEvent } from 'react';
import { CategoryDot, Empty, ErrorBox, Loading, StatusBadge } from '../components/ui';
import { errorMessage, useFindPlaces, useMergePlace, useRankPlaces, usePlaceDuplicates, usePlaceInfo, useSetPlaceInfo, type AdminPlaceRow, type PlaceInfo, type PlacePriceKind, type PlaceSort, type RankedPlaceRow } from '../lib/api';
import { t } from '../lib/i18n';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Find a place and merge it into another one (the merged place is archived, not deleted). */
export function Places() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<PlaceSort | ''>('');
  const found = useFindPlaces(sort === '' ? query : '');
  const ranked = useRankPlaces(query, sort);
  const list = sort === '' ? found : ranked;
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
      <label className="row" style={{ marginBottom: 12 }}>
        <span className="muted">{t('web.places.sortLabel')}</span>
        <select aria-label={t('web.places.sortLabel')} value={sort} onChange={(e) => setSort(e.target.value as PlaceSort | '')}>
          <option value="">{t('web.places.sort.none')}</option>
          <option value="popular">{t('web.places.sort.popular')}</option>
          <option value="visited">{t('web.places.sort.visited')}</option>
          <option value="reviewed">{t('web.places.sort.reviewed')}</option>
        </select>
      </label>
      <p className="muted small">{t('web.places.explain')}</p>
      {sort !== '' ? <p className="muted small">{t('web.places.sortExplain')}</p> : null}
      {(sort !== '' || query.length >= 2) && list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty /> : null}
      {(list.data ?? []).map((p) => (
        <PlaceCard key={p.id} p={p} />
      ))}
    </>
  );
}

function PlaceCard({ p }: { p: AdminPlaceRow | RankedPlaceRow }) {
  const [open, setOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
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
      {'visits' in p ? (
        <>
          <span />
          <span className="muted">
            {t('web.places.rankStats', { visits: p.visits, rating: p.rating_count > 0 ? String(p.rating_avg) : '–', ratingCount: p.rating_count })}
          </span>
        </>
      ) : null}
      {p.merged_into_id ? (
        <>
          <span />
          <span>{t('web.places.mergedInto', { id: p.merged_into_id })}</span>
        </>
      ) : null}
      {p.status === 'published' ? (
        <>
          <span />
          <div>
            {infoOpen ? (
              <InfoBox id={p.id} />
            ) : (
              <button className="btn secondary" onClick={() => setInfoOpen(true)}>
                {t('place.info.edit')}
              </button>
            )}
          </div>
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

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const PRICE_KINDS: PlacePriceKind[] = ['free', 'paid', 'donation'];
const monthFmt = new Intl.DateTimeFormat('tr-TR', { month: 'long', timeZone: 'UTC' });

/** Opening hours, season and price (same RPC as the app). */
function InfoBox({ id }: { id: string }) {
  const info = usePlaceInfo(id);
  if (info.isPending) return <Loading />;
  if (info.isError) return <ErrorBox message={errorMessage(info.error)} onRetry={() => void info.refetch()} />;
  if (!info.data) return <Empty />;
  return <InfoForm id={id} info={info.data} />;
}

function InfoForm({ id, info }: { id: string; info: PlaceInfo }) {
  const save = useSetPlaceInfo(id);
  const [hours, setHours] = useState(info.opening_hours ?? '');
  const [months, setMonths] = useState<number[]>(info.season_months ?? []);
  const [priceKind, setPriceKind] = useState<PlacePriceKind | null>(info.price_kind);
  const [priceNote, setPriceNote] = useState(info.price_note ?? '');
  const toggle = (m: number) => setMonths((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m].sort((a, b) => a - b)));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate({ hours, months, priceKind, priceNote });
  };
  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: 8 }}>
      <strong>{t('place.info.title')}</strong>
      <span className="muted small">{t('web.places.checks', { open: info.open_confirmations, closed: info.closed_reports })}</span>
      <label>
        {t('place.info.hours')}
        <input value={hours} maxLength={200} onChange={(e) => setHours(e.target.value)} placeholder={t('place.info.hoursHint')} />
      </label>
      <fieldset>
        <legend>{t('place.info.season')}</legend>
        <p className="muted small">{t('place.info.seasonHint')}</p>
        {MONTHS.map((m) => (
          <label key={m} style={{ marginRight: 10 }}>
            <input type="checkbox" checked={months.includes(m)} onChange={() => toggle(m)} /> {monthFmt.format(new Date(Date.UTC(2026, m - 1, 15)))}
          </label>
        ))}
      </fieldset>
      <label>
        {t('place.info.priceLabel')}
        <select value={priceKind ?? ''} onChange={(e) => setPriceKind(PRICE_KINDS.find((k) => k === e.target.value) ?? null)}>
          <option value="">{t('web.places.priceUnknown')}</option>
          {PRICE_KINDS.map((k) => (
            <option key={k} value={k}>
              {t(`place.info.price.${k}`)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t('place.info.priceNote')}
        <input value={priceNote} maxLength={200} onChange={(e) => setPriceNote(e.target.value)} />
      </label>
      {save.error ? <div className="alert bad">{errorMessage(save.error)}</div> : null}
      {save.isSuccess ? <p className="muted small">{t('web.places.infoSaved')}</p> : null}
      <div>
        <button className="btn" type="submit" disabled={save.isPending}>
          {t('common.save')}
        </button>
      </div>
    </form>
  );
}
