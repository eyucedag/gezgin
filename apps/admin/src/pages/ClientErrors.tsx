import { useState } from 'react';
import { Empty, ErrorBox, Loading } from '../components/ui';
import { errorMessage, useClientErrors } from '../lib/api';
import { groupClientErrors, type ClientErrorGroup } from '../lib/clientErrors';
import { dateTime, t } from '../lib/i18n';

const RANGES = [1, 7, 30] as const;

/** Automatic error reports from the app, grouped by error and screen. Reports carry no user reference. */
export function ClientErrors() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(7);
  const list = useClientErrors(days);
  const groups = groupClientErrors(list.data ?? []);
  return (
    <>
      <h1>{t('web.nav.clientErrors')}</h1>
      <p className="muted">{t('web.clientErrors.intro')}</p>
      <div className="tabs" role="tablist">
        {RANGES.map((d) => (
          <button key={d} role="tab" aria-selected={days === d} className={days === d ? 'on' : ''} onClick={() => setDays(d)}>
            {t(`web.clientErrors.range${d}`)}
          </button>
        ))}
      </div>
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && groups.length === 0 ? <Empty /> : null}
      {list.data && list.data.length > 0 ? <p className="muted small">{t('web.clientErrors.summary', { reports: list.data.length, groups: groups.length })}</p> : null}
      {groups.map((g) => (
        <GroupCard key={g.key} g={g} />
      ))}
    </>
  );
}

function GroupCard({ g }: { g: ClientErrorGroup }) {
  return (
    <div className="card kv" style={{ marginBottom: 12 }}>
      <span className="muted">{t('web.clientErrors.message')}</span>
      <span style={{ wordBreak: 'break-word' }}>
        <strong>{g.message}</strong>{' '}
        {g.fatal > 0 ? <span className="badge bad">{t('web.clientErrors.fatal', { count: g.fatal })}</span> : null}{' '}
        <span className="badge neutral">{t(`web.clientErrors.source.${g.source}`)}</span>
      </span>
      <span className="muted">{t('web.clientErrors.count')}</span>
      <span>{g.count}</span>
      <span className="muted">{t('web.clientErrors.screen')}</span>
      <span>{g.screen ?? '—'}</span>
      <span className="muted">{t('web.clientErrors.seen')}</span>
      <span>
        {dateTime.format(new Date(g.firstSeen))} → {dateTime.format(new Date(g.lastSeen))}
      </span>
      <span className="muted">{t('web.clientErrors.devices')}</span>
      <span>{g.platforms.join(', ') || '—'}</span>
      <span className="muted">{t('web.clientErrors.versions')}</span>
      <span>{g.versions.join(', ') || '—'}</span>
      {g.latest.stack ? (
        <>
          <span className="muted">{t('web.clientErrors.stack')}</span>
          <details>
            <summary>{t('web.clientErrors.showStack')}</summary>
            <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, maxHeight: 320, overflow: 'auto' }}>{g.latest.stack}</pre>
          </details>
        </>
      ) : null}
    </div>
  );
}
