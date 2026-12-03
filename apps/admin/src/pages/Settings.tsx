import { useEffect, useState } from 'react';
import { ErrorBox, Loading } from '../components/ui';
import { errorMessage, useSetSetting, useSettings } from '../lib/api';
import { dateTime, t } from '../lib/i18n';

const KEYS = ['verification_min_account_days', 'verification_min_approved_places', 'verification_min_reviews'] as const;

/** System settings: the "doğrulanmış gezgin" thresholds (stored in app_settings, changed only through admin_set_setting). */
export function Settings() {
  const list = useSettings();
  return (
    <>
      <h1>{t('web.settings.title')}</h1>
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data ? (
        <div className="card" style={{ display: 'grid', gap: 12 }}>
          <h2>{t('web.settings.verification')}</h2>
          <p className="muted small">{t('web.settings.verificationNote')}</p>
          {KEYS.map((k) => {
            const row = list.data.find((r) => r.key === k);
            return row ? <SettingRow key={k} k={k} value={Number(row.value)} updatedAt={row.updated_at} /> : null;
          })}
        </div>
      ) : null}
    </>
  );
}

function SettingRow({ k, value, updatedAt }: { k: string; value: number; updatedAt: string }) {
  const set = useSetSetting();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const n = Number(text);
  const valid = /^\d{1,4}$/.test(text) && n >= 0 && n <= 3650;
  return (
    <div className="field">
      <label htmlFor={k}>{t(`web.settings.keys.${k}`)}</label>
      <div className="row">
        <input id={k} inputMode="numeric" value={text} onChange={(e) => setText(e.target.value.trim())} style={{ maxWidth: 120 }} />
        <button className="btn primary" disabled={!valid || n === value || set.isPending} onClick={() => set.mutate({ key: k, value: n })}>
          {t('web.settings.save')}
        </button>
        {set.isSuccess && n === value ? <span className="muted small">{t('web.settings.saved')}</span> : null}
      </div>
      {!valid ? <span className="alert bad">{t('web.settings.invalid')}</span> : <span className="muted small">{t('web.settings.updated', { date: dateTime.format(new Date(updatedAt)) })}</span>}
      {set.error ? <div className="alert bad">{errorMessage(set.error)}</div> : null}
    </div>
  );
}
