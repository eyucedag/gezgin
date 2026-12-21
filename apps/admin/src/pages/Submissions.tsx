import { ATTRIBUTE_DEFS, attributesFor, subcategoryBySlug } from '@gezgin/shared';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BackLink, CategoryDot, Empty, ErrorBox, Loading, StatusBadge } from '../components/ui';
import { errorMessage, useClaim, useDuplicates, useReview, useBulkReject, useBulkArchive, useDeletePlaces, useRemoveSubmissionPhotos, useSubmission, useSubmissionPhotos, useSubmissions, useArchivePlace, useDistrictOf, useProvinceOf, useSubmissionsWithPhotos, useUnsurePhotoSubmissions, useUsernames } from '../lib/api';
import { SubmissionEditForm } from '../components/SubmissionEditForm';
import { coord, dateTime, t } from '../lib/i18n';
import { downloadPlacemark } from '../lib/kml';
import { useRemembered, useScrollRestore } from '../lib/listState';
import { go, goBack } from '../lib/router';
import { supabase } from '../lib/supabase';

// MapLibre (~1 MB) is loaded only when a submission is opened.
const MiniMap = lazy(() => import('../components/MiniMap').then((m) => ({ default: m.MiniMap })));

type SortKey = 'photo' | 'name' | 'category' | 'subcategory' | 'submitter' | 'date' | 'status' | 'popularity';

const catOf = (sub: string) => subcategoryBySlug(sub)?.category ?? '';

export function Submissions({ status }: { status: 'pending' | 'bulk' | 'changes' | 'bulkchanges' | 'approved' }) {
  const raw = useSubmissions(status === 'changes' || status === 'bulkchanges' ? ['changes_requested'] : status === 'approved' ? ['approved'] : ['pending_review', 'in_review'], status === 'approved');
  const list = { ...raw, data: raw.data?.filter((s) => (status === 'bulk' || status === 'bulkchanges' ? !s.submitter_id : status === 'pending' || status === 'changes' ? !!s.submitter_id : true)) };
  const showReviewer = status === 'approved' || status === 'changes' || status === 'bulkchanges';
  const names = useUsernames((list.data ?? []).flatMap((s) => [s.submitter_id, showReviewer ? s.reviewer_id : null]));
  const withPhotos = useSubmissionsWithPhotos().data;
  const unsure = useUnsurePhotoSubmissions().data;
  const archive = useArchivePlace();
  const bulkReject = useBulkReject();
  const bulkArchive = useBulkArchive();
  const deletePlaces = useDeletePlaces();
  const canSelect = status === 'bulk' || status === 'approved';
  // Approved rows can be taken off the map only when the place still exists.
  const selectable = (s: { resulting_place_id: string | null }) => status !== 'approved' || !!s.resulting_place_id;
  const [picked, setPicked] = useState<Set<string>>(new Set());
  // Filters, sort and scroll position come back when the user returns from a detail page.
  const [q, setQ] = useRemembered(`${status}:q`, '');
  const [photoF, setPhotoF] = useRemembered<'all' | 'with' | 'sure' | 'without' | 'unsure'>(`${status}:photo`, 'all');
  const [popF, setPopF] = useRemembered<'all' | 'views' | 'signals' | 'none'>(`${status}:pop`, 'all');
  const [subF, setSubF] = useRemembered(`${status}:sub`, '');
  const [catF, setCatF] = useRemembered(`${status}:cat`, '');
  const card = useRef<HTMLDivElement>(null);
  useScrollRestore(!!list.data && withPhotos !== undefined && unsure !== undefined, card);
  const cats = [...new Set((list.data ?? []).map((s) => catOf(s.subcategory)))].sort((a, b) => t(`categories.${a}`).localeCompare(t(`categories.${b}`), 'tr-TR'));
  const subs = [...new Set((list.data ?? []).filter((s) => !catF || catOf(s.subcategory) === catF).map((s) => s.subcategory))].sort((a, b) => t(`subcategories.${a}`).localeCompare(t(`subcategories.${b}`), 'tr-TR'));
  const needle = q.trim().toLocaleLowerCase('tr-TR');
  const shown = (list.data ?? []).filter(
    (s) =>
      (!needle || s.name.toLocaleLowerCase('tr-TR').includes(needle)) &&
      (!catF || catOf(s.subcategory) === catF) &&
      (!subF || s.subcategory === subF) &&
      (popF === 'all' || (popF === 'views' ? (s.web_views ?? 0) > 0 : popF === 'signals' ? (s.web_views ?? 0) === 0 && ((s.osm_signals ?? 0) > 0 || (s.commons_files ?? 0) > 0) : (s.web_views ?? 0) === 0 && (s.osm_signals ?? 0) === 0 && (s.commons_files ?? 0) === 0)) &&
      (photoF === 'all' || (photoF === 'with' ? !!withPhotos?.has(s.id) : photoF === 'without' ? !withPhotos?.has(s.id) : photoF === 'sure' ? !!withPhotos?.has(s.id) && !(unsure?.has(s.id) && s.status !== 'approved') : !!unsure?.has(s.id) && s.status !== 'approved')),
  );
  // Suggestions with photos first (stable: keeps the oldest-first order inside each group).
  const [sort, setSort] = useRemembered<{ key: SortKey; dir: 1 | -1 } | null>(`${status}:sort`, null);
  const submitterName = (id: string | null) => (id ? (names.data?.[id] ?? '') : t('admin.systemSubmitter'));
  const sortValue = (s: ReturnType<typeof useSubmissions>['data'] extends (infer R)[] | undefined ? R : never, key: SortKey) =>
    key === 'photo' ? String(withPhotos?.has(s.id) ? 0 : 1) : key === 'popularity' ? String((s.web_views ?? 0) * 1000 + Math.min(s.commons_files ?? 0, 99) * 10 + Math.min(s.osm_signals ?? 0, 9)).padStart(14, '0') : key === 'name' ? s.name : key === 'category' ? t(`categories.${catOf(s.subcategory)}`) : key === 'subcategory' ? t(`subcategories.${s.subcategory}`) : key === 'submitter' ? submitterName(s.submitter_id) : key === 'date' ? s.created_at : t(`submissions.status.${s.status}`);
  const rows = [...shown].sort((a, b) =>
    sort ? sort.dir * sortValue(a, sort.key).localeCompare(sortValue(b, sort.key), 'tr-TR') : Number(withPhotos?.has(b.id) ?? false) - Number(withPhotos?.has(a.id) ?? false),
  );
  const th = (key: SortKey, label: string) => (
    <th>
      <button type="button" className="link" onClick={() => setSort((cur) => (cur?.key === key ? { key, dir: cur.dir === 1 ? -1 : 1 } : { key, dir: key === 'popularity' ? -1 : 1 }))}>
        {label}{sort?.key === key ? (sort.dir === 1 ? ' ▲' : ' ▼') : ''}
      </button>
    </th>
  );
  return (
    <>
      <h1>{status === 'bulk' ? t('web.nav.bulk') : status === 'bulkchanges' ? t('web.nav.bulkChanges') : status === 'changes' ? t('admin.changes') : status === 'approved' ? t('web.nav.approved') : t('admin.pending')}</h1>
      {list.data && list.data.length > 0 ? (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('web.filters.search')} aria-label={t('web.filters.search')} />
          <select value={photoF} onChange={(e) => setPhotoF(e.target.value as typeof photoF)} aria-label={t('web.filters.photo')}>
            <option value="all">{t('web.filters.photoAll')}</option>
            <option value="with">{t('web.filters.photoWith')}</option>
            <option value="sure">{t('web.filters.photoSure')}</option>
            <option value="without">{t('web.filters.photoWithout')}</option>
            <option value="unsure">{t('web.filters.photoUnsure')}</option>
          </select>
          {status === 'bulk' ? (
            <select value={popF} onChange={(e) => setPopF(e.target.value as typeof popF)} aria-label={t('web.filters.popularity')}>
              <option value="all">{t('web.filters.popAll')}</option>
              <option value="views">{t('web.filters.popViews')}</option>
              <option value="signals">{t('web.filters.popSignals')}</option>
              <option value="none">{t('web.filters.popNone')}</option>
            </select>
          ) : null}
          <select value={catF} onChange={(e) => { setCatF(e.target.value); setSubF(''); }} aria-label={t('web.fields.category')}>
            <option value="">{t('web.filters.catAll')}</option>
            {cats.map((x) => (<option key={x} value={x}>{t(`categories.${x}`)}</option>))}
          </select>
          <select value={subF} onChange={(e) => setSubF(e.target.value)} aria-label={t('web.filters.subcategory')}>
            <option value="">{t('web.filters.subAll')}</option>
            {subs.map((x) => (<option key={x} value={x}>{t(`subcategories.${x}`)}</option>))}
          </select>
          <span className="muted" style={{ alignSelf: 'center' }}>{t('web.filters.shown', { shown: shown.length, total: list.data.length })}</span>
        </div>
      ) : null}
      {list.data && withPhotos ? <p className="muted">{t('web.fields.photoCounts', { withCount: shown.filter((x) => withPhotos.has(x.id)).length, withoutCount: shown.filter((x) => !withPhotos.has(x.id)).length })}</p> : null}
      {canSelect && picked.size > 0 ? (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
          <span>{t('web.filters.selectedCount', { count: picked.size })}</span>
          {status === 'approved' ? (
            <button
              type="button"
              className="btn danger"
              disabled={bulkArchive.isPending}
              onClick={() => {
                if (!window.confirm(t('web.filters.bulkArchiveConfirm', { count: picked.size }))) return;
                const items = rows.filter((r) => picked.has(r.id) && r.resulting_place_id).map((r) => ({ id: r.id, placeId: r.resulting_place_id as string }));
                bulkArchive.mutate(items, { onSuccess: (failed) => { setPicked(new Set(failed)); if (failed.length) window.alert(t('web.filters.bulkArchiveFailed', { failed: failed.length })); } });
              }}
            >
              {t('web.filters.bulkArchive')}
            </button>
          ) : null}
          {status === 'approved' ? (
            <button
              type="button"
              className="btn danger"
              disabled={deletePlaces.isPending}
              onClick={() => {
                if (!window.confirm(t('web.filters.bulkDeleteConfirm', { count: picked.size }))) return;
                const items = rows.filter((r) => picked.has(r.id) && r.resulting_place_id);
                deletePlaces.mutate(items.map((r) => r.resulting_place_id as string), {
                  onSuccess: (deleted) => {
                    const gone = new Set(deleted);
                    setPicked(new Set(items.filter((r) => !gone.has(r.resulting_place_id as string)).map((r) => r.id)));
                    if (gone.size < items.length) window.alert(t('web.filters.bulkDeleteSkipped', { skipped: items.length - gone.size }));
                  },
                });
              }}
            >
              {t('web.filters.bulkDelete')}
            </button>
          ) : null}
          {status !== 'approved' ? (
          <button
            type="button"
            className="btn danger"
            disabled={bulkReject.isPending}
            onClick={() => {
              if (!window.confirm(t('web.filters.bulkRejectConfirm', { count: picked.size }))) return;
              bulkReject.mutate(
                { ids: [...picked], feedback: t('web.filters.bulkRejectReason') },
                { onSuccess: (failed) => { setPicked(new Set(failed)); if (failed.length) window.alert(t('web.filters.bulkRejectFailed', { failed: failed.length })); } },
              );
            }}
          >
            {t('web.filters.bulkReject')}
          </button>
          ) : null}
        </div>
      ) : null}
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty>{t('admin.queueEmpty')}</Empty> : null}
      {list.data && list.data.length > 0 ? (
        <div className="card" ref={card}>
          <table>
            <thead>
              <tr>
                {canSelect ? (
                  <th style={{ width: 1 }}>
                    <input
                      type="checkbox"
                      aria-label={t('web.filters.selectAll')}
                      checked={rows.some(selectable) && rows.filter(selectable).every((r) => picked.has(r.id))}
                      onChange={(e) => setPicked(e.target.checked ? new Set(rows.filter(selectable).map((r) => r.id)) : new Set())}
                    />
                  </th>
                ) : null}
                {th('name', t('web.fields.name'))}
                <th style={{ minWidth: 64, whiteSpace: 'nowrap' }}>{th('photo', '📷').props.children}</th>
                {status === 'bulk' ? th('popularity', t('web.fields.popularity')) : null}
                {th('category', t('web.fields.category'))}
                {th('subcategory', t('web.fields.subcategory'))}
                {th('submitter', t('web.fields.submitter'))}
                {th('date', t('web.fields.date'))}
                {th('status', t('web.fields.status'))}
                {status === 'approved' ? <th /> : null}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="clickable" tabIndex={0} onClick={() => go(`/submission/${s.id}`)} onKeyDown={(e) => e.key === 'Enter' && go(`/submission/${s.id}`)}>
                  {canSelect ? (
                    <td style={{ width: 1 }} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        aria-label={t('web.filters.selectRow', { name: s.name })}
                        checked={picked.has(s.id)}
                        disabled={!selectable(s)}
                        onChange={(e) => setPicked((cur) => { const n = new Set(cur); if (e.target.checked) n.add(s.id); else n.delete(s.id); return n; })}
                      />
                    </td>
                  ) : null}
                  <td><CategoryDot subcategory={s.subcategory} />{s.name}</td>
                  <td style={{ whiteSpace: 'nowrap', minWidth: 64 }}>{withPhotos?.has(s.id) ? unsure?.has(s.id) && s.status !== 'approved' ? <span title={t('web.fields.unsurePhoto')} aria-label={t('web.fields.unsurePhoto')}>📷❓</span> : <span title={t('web.fields.hasPhoto')} aria-label={t('web.fields.hasPhoto')}>📷</span> : null}</td>
                  {status === 'bulk' ? <td style={{ whiteSpace: 'nowrap' }}>{(s.web_views ?? 0) > 0 ? t('web.fields.popularityViews', { n: (s.web_views ?? 0).toLocaleString('tr-TR') }) : (s.commons_files ?? 0) > 0 ? t('web.fields.popularityCommons', { n: s.commons_files ?? 0 }) : (s.osm_signals ?? 0) > 0 ? t('web.fields.popularitySignals', { n: s.osm_signals ?? 0 }) : '–'}</td> : null}
                  <td>{t(`categories.${catOf(s.subcategory)}`)}</td>
                  <td>{t(`subcategories.${s.subcategory}`)}</td>
                  <td>{s.submitter_id ? (names.data?.[s.submitter_id] ?? '…') : t('admin.systemSubmitter')}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{dateTime.format(new Date(s.created_at))}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <StatusBadge status={s.status} label={t(`submissions.status.${s.status}`)} />
                    {showReviewer && s.reviewer_id ? <span className="muted"> · {names.data?.[s.reviewer_id] ?? '…'}</span> : null}
                  </td>
                  {status === 'approved' ? (
                    <td style={{ whiteSpace: 'nowrap', width: 1 }} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap' }}>
                        <button type="button" className="btn secondary" style={{ padding: '2px 10px' }} onClick={() => go(`/submission/${s.id}?edit=1`)}>{t('web.edit.open')}</button>
                        {s.resulting_place_id ? (
                          <button
                            type="button"
                            className="btn danger"
                            style={{ padding: '2px 10px' }}
                            disabled={archive.isPending}
                            onClick={() => {
                              if (window.confirm(t('web.edit.removeConfirm'))) archive.mutate(s.resulting_place_id as string);
                            }}
                          >
                            {t('web.edit.removeShort')}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}

/** The list a suggestion belongs to: where "back" goes when the user did not come from one of our own pages. */
function listOf(s: { status: string; submitter_id: string | null }) {
  if (s.status === 'approved') return '/submissions?status=approved';
  if (s.status === 'changes_requested') return s.submitter_id ? '/submissions?status=changes' : '/submissions?status=bulkchanges';
  return s.submitter_id ? '/submissions' : '/submissions?status=bulk';
}

export function SubmissionDetail({ id }: { id: string }) {
  const sub = useSubmission(id);
  const s = sub.data;
  const dup = useDuplicates(s);
  const photos = useSubmissionPhotos(s?.id);
  const removePhotos = useRemoveSubmissionPhotos();
  const names = useUsernames([s?.submitter_id, s?.reviewer_id]);
  const claim = useClaim();
  const review = useReview();
  const [feedback, setFeedback] = useState('');
  const [editing, setEditing] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('edit') === '1');
  const archive = useArchivePlace();
  const [local, setLocal] = useState<string | null>(null);
  const [me, setMe] = useState<string | null>(null);
  const claimed = useRef(false);

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setMe(data.user?.id ?? null));
  }, []);
  useEffect(() => {
    if (s && s.status === 'pending_review' && !claimed.current) {
      claimed.current = true;
      claim.mutate(s.id);
    }
  }, [s, claim]);

  if (sub.isPending) return <Loading />;
  if (sub.isError) return <ErrorBox message={errorMessage(sub.error)} />;
  if (!s) return <Empty />;

  const category = subcategoryBySlug(s.subcategory)?.category ?? '';
  const awaiting = s.status === 'pending_review' || s.status === 'in_review';
  const lockedByOther = !!s.locked_by && s.locked_by !== me && !!s.locked_until && new Date(s.locked_until) > new Date();
  const attrs = attributesFor(s.subcategory).filter((d) => (s.attributes as Record<string, unknown>)[d.key] !== undefined);
  const attrValue = (key: string, v: unknown) =>
    ATTRIBUTE_DEFS.find((d) => d.key === key)?.type === 'text' ? String(v) : t(`attributes.${key}.options.${String(v)}`);

  const act = (action: 'approve' | 'request_changes' | 'reject') => {
    setLocal(null);
    if (action !== 'approve' && feedback.trim().length < 3) return setLocal(t('admin.detail.feedbackRequired'));
    if (action === 'approve' && !window.confirm(`${t('admin.detail.approve')}: ${s.name}?`)) return;
    review.mutate({ id: s.id, action, feedback: feedback.trim() }, { onSuccess: () => goBack(listOf(s)) });
  };

  return (
    <>
      <BackLink to={listOf(s)} />
      <h1><CategoryDot subcategory={s.subcategory} />{s.name}</h1>
      <div className="grid">
        <Suspense fallback={<div className="map" />}>
          <MiniMap lng={s.lng} lat={s.lat} subcategory={s.subcategory} />
        </Suspense>
        {editing && s ? (
          <SubmissionEditForm
            initial={{ id: s.id, name: s.name, subcategory: s.subcategory, extraSubcategories: s.extra_subcategories ?? [], description: s.description, attributes: s.attributes as Record<string, string | boolean>, sensitivity: s.sensitivity === 'approximate' ? 'approximate' : 'public' }}
            onDone={() => setEditing(false)}
            approved={s.status === 'approved'}
          />
        ) : null}
        {(awaiting || s.status === 'changes_requested' || (s.status === 'approved' && s.resulting_place_id)) && !editing ? (
          <div className="row">
            <button type="button" className="btn secondary" onClick={() => setEditing(true)}>{t('web.edit.open')}</button>
            {s.status === 'approved' && s.resulting_place_id ? (
              <button
                type="button"
                className="btn danger"
                disabled={archive.isPending}
                onClick={() => {
                  if (window.confirm(t('web.edit.removeConfirm'))) archive.mutate(s.resulting_place_id as string);
                }}
              >
                {t('web.edit.remove')}
              </button>
            ) : null}
          </div>
        ) : null}
        {archive.isSuccess ? <div className="alert ok">{t('web.edit.removed')}</div> : null}
        {archive.error ? <div className="alert bad">{errorMessage(archive.error)}</div> : null}
        <div className="card kv">
          <span className="muted">{t('web.fields.category')}</span><span>{t(`subcategories.${s.subcategory}`)} · {t(`categories.${category}`)}</span>
          <span className="muted">{t('web.fields.status')}</span><span><StatusBadge status={s.status} label={t(`submissions.status.${s.status}`)} />{(s.status === 'approved' || s.status === 'changes_requested') && s.reviewer_id ? <span className="muted"> · {names.data?.[s.reviewer_id] ?? '…'}</span> : null}</span>
          <span className="muted">{t('web.fields.submitter')}</span><span>{s.submitter_id ? (names.data?.[s.submitter_id] ?? '…') : t('admin.systemSubmitter')} · {dateTime.format(new Date(s.created_at))}</span>
          <span className="muted">{t('web.fields.location')}</span><span><button type="button" className="link" title={t('web.fields.openInEarth')} onClick={() => downloadPlacemark(s.name, s.lat, s.lng)}>{coord.format(s.lat)} {coord.format(s.lng)}</button> {s.sensitivity === 'approximate' ? t('web.fields.approxShown') : ''}</span>
          <span className="muted">{t('web.fields.province')}</span><span><ProvinceName lat={s.lat} lng={s.lng} /></span>
          <span className="muted">{t('web.fields.district')}</span><span><DistrictName lat={s.lat} lng={s.lng} /></span>
          <span className="muted">{t('web.fields.details')}</span><span>{s.description || '—'}</span>
          {attrs.map((d) => (
            <span key={d.key} style={{ display: 'contents' }}>
              <span className="muted">{t(`attributes.${d.key}.label`)}</span>
              <span>{attrValue(d.key, (s.attributes as Record<string, unknown>)[d.key])}</span>
            </span>
          ))}
          <span className="muted">{t('web.fields.source')}</span>
          <span>
            {t(`sourceKinds.${s.source_kind}`)}{s.source_name ? ` · ${s.source_name}` : ''}{' '}
            {s.source_url?.startsWith('https://') ? <a href={s.source_url} target="_blank" rel="noopener noreferrer">{t('web.fields.link')}</a> : null}
          </span>
          {s.reviewer_feedback ? (<><span className="muted">{t('web.fields.previousNote')}</span><span>{s.reviewer_feedback}{s.reviewer_id ? <span className="muted"> · {names.data?.[s.reviewer_id] ?? '…'}</span> : null}</span></>) : null}
        </div>

        <div className="card">
          <strong>{t('place.new.photos')}</strong>
          {photos.isPending ? <Loading /> : null}
          {photos.data?.some((p) => p.match_unsure) && s.status !== 'approved' ? <p className="alert">{t('web.fields.unsurePhotoNote')}</p> : null}
          {photos.data && photos.data.length === 0 ? <p className="muted">{t('admin.detail.noPhotos')}</p> : null}
          <div className="photo-grid">
            {(photos.data ?? []).map((p) => (p.fullUrl ? <a key={p.id} href={p.fullUrl} target="_blank" rel="noopener noreferrer"><img src={p.thumbUrl ?? p.fullUrl} alt="" loading="lazy" /></a> : null))}
          </div>
          {!s.submitter_id && (awaiting || s.status === 'changes_requested' || s.status === 'approved') && photos.data && photos.data.length > 0 ? (
            <button
              type="button"
              className="btn danger"
              style={{ marginTop: 8 }}
              disabled={removePhotos.isPending}
              onClick={() => {
                if (!window.confirm(t('web.filters.removePhotosConfirmOne'))) return;
                removePhotos.mutate([s.id]);
              }}
            >
              {t('web.filters.removePhotos')}
            </button>
          ) : null}
        </div>

        {dup.data && dup.data.length > 0 ? (
          <div className="alert bad">
            <strong>{t('admin.possibleDuplicates', { count: dup.data.length })}</strong>
            <ul>{dup.data.map((d) => <li key={d.id}>{d.name} · {d.distance_m} m</li>)}</ul>
          </div>
        ) : null}

        {!awaiting ? <div className="alert">{t('admin.detail.notAwaiting')}</div> : null}
        {awaiting && lockedByOther ? <div className="alert">{t('admin.lockedByOther')}</div> : null}
        {awaiting ? (
          <div className="card grid">
            <div className="field">
              <label htmlFor="fb">{t('admin.detail.feedbackLabel')}</label>
              <textarea id="fb" maxLength={1000} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
              <span className="muted small">{t('admin.detail.feedbackRequired')}</span>
            </div>
            {local ? <div className="alert bad">{local}</div> : null}
            {review.error ? <div className="alert bad">{errorMessage(review.error)}</div> : null}
            <div className="row">
              <button className="btn primary" disabled={review.isPending} onClick={() => act('approve')}>{t('admin.detail.approve')}</button>
              <button className="btn secondary" disabled={review.isPending} onClick={() => act('request_changes')}>{t('admin.detail.requestChanges')}</button>
              <button className="btn danger" disabled={review.isPending} onClick={() => act('reject')}>{t('admin.detail.reject')}</button>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}

function ProvinceName({ lat, lng }: { lat: number; lng: number }) {
  const q = useProvinceOf(lat, lng);
  return <>{q.isLoading ? '…' : q.data ?? '—'}</>;
}

function DistrictName({ lat, lng }: { lat: number; lng: number }) {
  const q = useDistrictOf(lat, lng);
  return <>{q.isLoading ? '…' : q.data ?? '—'}</>;
}
