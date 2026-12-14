import {
  PLACE_LIMITS,
  SOURCE_KINDS,
  activeCategories,
  EXTRA_SUBCATEGORIES_MAX,
  attributesForAll,
  googleMapsPlaceName,
  isShortMapsLink,
  parsePointInput,
  placeCreateSchema,
  subcategoriesOf,
} from '@gezgin/shared';
import { useState, type FormEvent } from 'react';
import { PickMap } from '../components/PickMap';
import { errorMessage, useAddPlace, useDuplicateCandidates } from '../lib/api';
import { coord, t } from '../lib/i18n';

type Point = { lng: number; lat: number };
type AttrValue = string | boolean;

/** Quick "add place" for admins: point from map click, coordinates or a Google Maps link; published directly. */
export function AddPlace() {
  const add = useAddPlace();
  const [point, setPoint] = useState<Point | null>(null);
  const [pointText, setPointText] = useState('');
  const [pointError, setPointError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [extras, setExtras] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [attributes, setAttributes] = useState<Record<string, AttrValue>>({});
  const [sourceKind, setSourceKind] = useState<string>('site_visit');
  const [sourceUrl, setSourceUrl] = useState('');
  const [sensitivity, setSensitivity] = useState<'public' | 'approximate'>('public');
  const [files, setFiles] = useState<File[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(null);
  const dups = useDuplicateCandidates(point, subcategory, name);

  const readPoint = () => {
    const text = pointText.trim();
    if (!text) return;
    const p = parsePointInput(text);
    if (p) {
      setPoint(p);
      setPointError(null);
      const n = googleMapsPlaceName(text);
      if (n && !name) setName(n);
    } else setPointError(t(isShortMapsLink(text) ? 'web.addPlace.shortLink' : 'web.addPlace.badPoint'));
  };

  // Keep the marks the remaining subcategories still allow; only the rest is dropped.
  const keepAllowedAttributes = (subs: string[]) => {
    const allowed = new Set(attributesForAll(subs.filter(Boolean)).map((d) => d.key));
    setAttributes((cur) => Object.fromEntries(Object.entries(cur).filter(([k]) => allowed.has(k))));
  };

  const setAttr = (key: string, value: AttrValue | undefined) =>
    setAttributes((cur) => {
      const next = { ...cur };
      if (value === undefined || value === '') delete next[key];
      else next[key] = value;
      return next;
    });

  const reset = () => {
    setPoint(null);
    setPointText('');
    setName('');
    setExtras([]);
    setDescription('');
    setAttributes({});
    setSourceUrl('');
    setFiles([]);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setDoneId(null);
    if (!point) return setFormError(t('web.addPlace.needPoint'));
    if (files.length < PLACE_LIMITS.photosMin || files.length > PLACE_LIMITS.photosMax)
      return setFormError(t('web.addPlace.needPhotos', { max: PLACE_LIMITS.photosMax }));
    const parsed = placeCreateSchema.safeParse({ name, subcategory, extraSubcategories: extras, description, lng: point.lng, lat: point.lat, sensitivity, attributes, sourceKind, sourceUrl });
    if (!parsed.success) return setFormError(parsed.error.issues.map((i) => t(i.message)).join(' · '));
    add.mutate(
      { values: parsed.data, files },
      {
        onSuccess: (id) => {
          setDoneId(id);
          reset();
        },
      },
    );
  };

  const attrDefs = subcategory ? attributesForAll([subcategory, ...extras]) : [];
  const toggleExtra = (slug: string) => {
    setExtras((cur) => (cur.includes(slug) ? cur.filter((x) => x !== slug) : cur.length >= EXTRA_SUBCATEGORIES_MAX ? cur : [...cur, slug]));
  };
  const subs = category ? subcategoriesOf(category).filter((s) => s.active) : [];

  return (
    <div className="grid">
      <h1>{t('web.addPlace.title')}</h1>
      <p className="muted">{t('web.addPlace.intro')}</p>
      {doneId ? <div className="alert ok">{t('web.addPlace.done')}</div> : null}

      <section className="card grid">
        <strong>{t('web.addPlace.pointTitle')}</strong>
        <div className="row">
          <input
            style={{ flex: 1, minWidth: 240 }}
            value={pointText}
            onChange={(e) => setPointText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                readPoint();
              }
            }}
            placeholder={t('web.addPlace.pointPlaceholder')}
            aria-label={t('web.addPlace.pointTitle')}
          />
          <button type="button" className="btn secondary" onClick={readPoint}>
            {t('web.addPlace.showOnMap')}
          </button>
        </div>
        {pointError ? <div className="alert bad">{pointError}</div> : null}
        <p className="muted small">{t('web.addPlace.mapHint')}</p>
        <PickMap point={point} onPick={setPoint} />
        {point ? (
          <p className="small">
            {t('web.fields.coordsLine', { lat: coord.format(point.lat), lng: coord.format(point.lng) })}
          </p>
        ) : null}
        {dups.data && dups.data.length > 0 ? (
          <div className="alert bad">
            <strong>{t('place.new.duplicatesTitle')}</strong>
            <ul>
              {dups.data.map((d) => (
                <li key={d.id}>
                  {d.name} · {Math.round(d.distance_m)} m
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <form className="card grid" onSubmit={submit}>
        <label>
          {t('place.new.name')}
          <input value={name} maxLength={PLACE_LIMITS.nameMax} onChange={(e) => setName(e.target.value)} required />
        </label>
        <div className="row">
          <label>
            {t('place.new.category')}
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setSubcategory('');
                keepAllowedAttributes(extras);
              }}
              required
            >
              <option value="" />
              {activeCategories().map((c) => (
                <option key={c.slug} value={c.slug}>
                  {t(`categories.${c.slug}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('place.new.subcategory')}
            <select
              value={subcategory}
              onChange={(e) => {
                setSubcategory(e.target.value);
                setExtras((cur) => cur.filter((x) => x !== e.target.value));
                keepAllowedAttributes([e.target.value, ...extras.filter((x) => x !== e.target.value)]);
              }}
              required
              disabled={!category}
            >
              <option value="" />
              {subs.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {t(`subcategories.${s.slug}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {subcategory ? (
          <details>
            <summary>
              {t('place.new.multiHint', { max: EXTRA_SUBCATEGORIES_MAX + 1 })} ({extras.length}/{EXTRA_SUBCATEGORIES_MAX})
            </summary>
            {activeCategories().map((c) => (
              <fieldset key={c.slug}>
                <legend>{t(`categories.${c.slug}`)}</legend>
                {subcategoriesOf(c.slug)
                  .filter((x) => x.active && x.slug !== subcategory)
                  .map((x) => (
                    <label key={x.slug} className="inline">
                      <input type="checkbox" checked={extras.includes(x.slug)} onChange={() => toggleExtra(x.slug)} />
                      {t(`subcategories.${x.slug}`)}
                    </label>
                  ))}
              </fieldset>
            ))}
          </details>
        ) : null}
        <label>
          {t('place.new.description')}
          <textarea rows={4} value={description} maxLength={PLACE_LIMITS.descriptionMax} onChange={(e) => setDescription(e.target.value)} />
        </label>

        {attrDefs.length > 0 ? (
          <fieldset>
            <legend>{t('place.new.attributes')}</legend>
            <div className="row">
              {attrDefs.map((d) =>
                d.type === 'boolean' ? (
                  <label key={d.key} style={{ marginRight: 10 }}>
                    <input type="checkbox" checked={attributes[d.key] === true} onChange={(e) => setAttr(d.key, e.target.checked ? true : undefined)} />{' '}
                    {t(`attributes.${d.key}.label`)}
                  </label>
                ) : d.type === 'enum' ? (
                  <label key={d.key}>
                    {t(`attributes.${d.key}.label`)}
                    <select value={typeof attributes[d.key] === 'string' ? String(attributes[d.key]) : ''} onChange={(e) => setAttr(d.key, e.target.value)}>
                      <option value="" />
                      {(d.options ?? []).map((o) => (
                        <option key={o} value={o}>
                          {t(`attributes.${d.key}.options.${o}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <label key={d.key}>
                    {t(`attributes.${d.key}.label`)}
                    <input
                      value={typeof attributes[d.key] === 'string' ? String(attributes[d.key]) : ''}
                      maxLength={d.maxLength ?? 120}
                      onChange={(e) => setAttr(d.key, e.target.value)}
                    />
                  </label>
                ),
              )}
            </div>
            <p className="muted small">{t('place.new.officialHint')}</p>
          </fieldset>
        ) : null}

        <div className="row">
          <label>
            {t('place.new.sourceKind')}
            <select value={sourceKind} onChange={(e) => setSourceKind(e.target.value)}>
              {SOURCE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t(`sourceKinds.${k}`)}
                </option>
              ))}
            </select>
          </label>
          <label style={{ flex: 1 }}>
            {t('place.new.sourceUrl')}
            <input type="url" value={sourceUrl} maxLength={PLACE_LIMITS.urlMax} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://" />
          </label>
          <label>
            {t('place.new.sensitivity')}
            <select value={sensitivity} onChange={(e) => setSensitivity(e.target.value === 'approximate' ? 'approximate' : 'public')}>
              <option value="public">{t('place.new.sensitivityPublic')}</option>
              <option value="approximate">{t('place.new.sensitivityApproximate')}</option>
            </select>
          </label>
        </div>

        <label>
          {t('place.new.photos')}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            multiple
            onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, PLACE_LIMITS.photosMax))}
          />
          <span className="muted small">{t('place.new.photosHint', { max: PLACE_LIMITS.photosMax })}</span>
        </label>
        {files.length > 0 ? <p className="small">{t('web.addPlace.photoCount', { n: files.length })}</p> : null}

        {formError ? <div className="alert bad">{formError}</div> : null}
        {add.error ? <div className="alert bad">{errorMessage(add.error)}</div> : null}
        <div>
          <button type="submit" className="btn" disabled={add.isPending}>
            {add.isPending ? t('web.addPlace.saving') : t('place.new.submit')}
          </button>
        </div>
      </form>
    </div>
  );
}
