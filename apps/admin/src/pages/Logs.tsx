import { Empty, ErrorBox, Loading } from '../components/ui';
import { errorMessage, useLogs, useUsernames } from '../lib/api';
import { dateTime, t } from '../lib/i18n';

export function Logs() {
  const logs = useLogs();
  const names = useUsernames((logs.data ?? []).map((l) => l.actor_id));
  return (
    <>
      <h1>{t('web.logs.title')}</h1>
      {logs.isPending ? <Loading /> : null}
      {logs.isError ? <ErrorBox message={errorMessage(logs.error)} onRetry={() => void logs.refetch()} /> : null}
      {logs.data && logs.data.length === 0 ? <Empty /> : null}
      {logs.data && logs.data.length > 0 ? (
        <div className="card">
          <table>
            <thead>
              <tr><th>{t('web.logs.when')}</th><th>{t('web.logs.actor')}</th><th>{t('web.logs.action')}</th><th>{t('web.logs.entity')}</th><th>{t('web.fields.note')}</th></tr>
            </thead>
            <tbody>
              {logs.data.map((l) => (
                <tr key={l.id}>
                  <td>{dateTime.format(new Date(l.created_at))}</td>
                  <td>{l.actor_id ? (names.data?.[l.actor_id] ?? '…') : t('web.logs.system')}</td>
                  <td>{l.action}{l.to_status ? ` → ${l.to_status}` : ''}</td>
                  <td className="small muted">{l.entity_type}</td>
                  <td>{l.note ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
