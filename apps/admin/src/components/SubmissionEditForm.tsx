import { EXTRA_SUBCATEGORIES_MAX, PLACE_LIMITS, activeCategories, attributesForAll, subcategoryBySlug, subcategoriesOf } from '@gezgin/shared';
import { useState, type FormEvent } from 'react';
import { errorMessage, useUpdateSubmission, type SubmissionEdit } from '../lib/api';
import { t } from '../lib/i18n';

type AttrValue = string | boolean;

/** Edit form for a suggestion awaiting a decision (same fields and marks as "add place"). */
export function SubmissionEditForm({ initial, onDone, approved = false }: { initial: SubmissionEdit; onDone: () => void; approved?: boolean }) {
  const update = useUpdateSubmission(approved);
  const [name, setName] = useState(initial.name);
  const [category, setCategory] = useState<string>(subcategoryBySlug(initial.subcategory)?.category ?? '');
  const [subcategory, setSubcategory] = useState(initial.subcategory);
  const [extras, setExtras] = useState<string[]>(initial.extraSubcategories);
  const [description, setDescription] = useState(initial.description);
  const [attributes, setAttributes] = useState<Record<string, AttrValue>>(initial.attributes);
  const [sensitivity, setSensitivity] = useState(initial.sensitivity);

  const keepAllowed = (subs: string[]) => {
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
  const toggleExtra = (slug: string) => {
    const next = extras.includes(slug) ? extras.filter((x) => x !== slug) : extras.length >= EXTRA_SUBCATEGORIES_MAX ? extras : [...extras, slug];
    setExtras(next);
    keepAllowed([subcategory, ...next]);
  };
  const attrDefs = subcategory ? attributesForAll([subcategory, ...extras]) : [];
  const subs = category ? subcategoriesOf(category).filter((s) => s.active) : [];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    update.mutate({ id: initial.id, name, subcategory, extraSubcategories: extras, description, attributes, sensitivity }, { onSuccess: onDone });
  };

  return (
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
              keepAllowed(extras);
            }}
            required
          >
            <option value="" />
            {activeCategories().map((c) => (
              <option key={c.slug} value={c.slug}>{t(`categories.${c.slug}`)}</option>
            ))}
          </select>
        </label>
        <label>
          {t('place.new.subcategory')}
          <select
            value={subcategory}
            onChange={(e) => {
              setSubcategory(e.target.value);
              const rest = extras.filter((x) => x !== e.target.value);
              setExtras(rest);
              keepAllowed([e.target.value, ...rest]);
            }}
            required
            disabled={!category}
          >
            <option value="" />
            {subs.map((s) => (
              <option key={s.slug} value={s.slug}>{t(`subcategories.${s.slug}`)}</option>
            ))}
          </select>
        </label>
      </div>
      {subcategory ? (
        <details>
          <summary>{t('place.new.multiHint', { max: EXTRA_SUBCATEGORIES_MAX + 1 })} ({extras.length}/{EXTRA_SUBCATEGORIES_MAX})</summary>
          {activeCategories().map((c) => (
            <fieldset key={c.slug}>
              <legend>{t(`categories.${c.slug}`)}</legend>
              {subcategoriesOf(c.slug).filter((x) => x.active && x.slug !== subcategory).map((x) => (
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
                  <input type="checkbox" checked={attributes[d.key] === true} onChange={(e) => setAttr(d.key, e.target.checked ? true : undefined)} /> {t(`attributes.${d.key}.label`)}
                </label>
              ) : d.type === 'enum' ? (
                <label key={d.key}>
                  {t(`attributes.${d.key}.label`)}
                  <select value={typeof attributes[d.key] === 'string' ? String(attributes[d.key]) : ''} onChange={(e) => setAttr(d.key, e.target.value)}>
                    <option value="" />
                    {(d.options ?? []).map((o) => (
                      <option key={o} value={o}>{t(`attributes.${d.key}.options.${o}`)}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <label key={d.key}>
                  {t(`attributes.${d.key}.label`)}
                  <input value={typeof attributes[d.key] === 'string' ? String(attributes[d.key]) : ''} maxLength={d.maxLength ?? 120} onChange={(e) => setAttr(d.key, e.target.value)} />
                </label>
              ),
            )}
          </div>
        </fieldset>
      ) : null}
      <label>
        {t('place.new.sensitivity')}
        <select value={sensitivity} onChange={(e) => setSensitivity(e.target.value === 'approximate' ? 'approximate' : 'public')}>
          <option value="public">{t('place.new.sensitivityPublic')}</option>
          <option value="approximate">{t('place.new.sensitivityApproximate')}</option>
        </select>
      </label>
      {update.error ? <div className="alert bad">{errorMessage(update.error)}</div> : null}
      <div className="row">
        <button type="submit" className="btn" disabled={update.isPending}>{t('web.edit.save')}</button>
        <button type="button" className="btn ghost" onClick={onDone}>{t('web.edit.cancel')}</button>
      </div>
    </form>
  );
}
