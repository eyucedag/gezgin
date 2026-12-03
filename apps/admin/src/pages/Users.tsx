import { useState, type FormEvent } from 'react';
import { Empty, ErrorBox, Loading } from '../components/ui';
import { errorMessage, useFindUsers, useUserAction, type UserRow } from '../lib/api';
import { dateTime, t } from '../lib/i18n';

/** People: search, roles, moderator role on/off, verified badge removal, reinstating a restricted/suspended account. */
export function Users() {
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const list = useFindUsers(query);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setQuery(text.trim());
  };
  return (
    <>
      <h1>{t('web.users.title')}</h1>
      <form className="row" onSubmit={submit} style={{ marginBottom: 12 }}>
        <input aria-label={t('web.common.search')} value={text} maxLength={60} onChange={(e) => setText(e.target.value)} placeholder={t('web.users.searchHint')} />
        <button className="btn secondary" type="submit">
          {t('web.common.search')}
        </button>
      </form>
      <p className="muted small">
        {t('web.users.note')} {t('web.users.noEmail')}
      </p>
      {list.isPending ? <Loading /> : null}
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Empty /> : null}
      {(list.data ?? []).map((u) => (
        <UserCard key={u.id} u={u} />
      ))}
    </>
  );
}

function UserCard({ u }: { u: UserRow }) {
  const act = useUserAction();
  const roles = u.roles ?? [];
  const isMod = roles.includes('moderator');
  const ask = (key: string) => window.confirm(t(key, { username: u.username }));
  return (
    <div className="card kv" style={{ marginBottom: 12 }}>
      <span className="muted">@</span>
      <span>
        <strong>{u.display_name}</strong> @{u.username} · {t('web.users.joined', { date: dateTime.format(new Date(u.created_at)) })}
      </span>
      <span className="muted">{t('web.users.roleLabel')}</span>
      <span>
        {roles.map((r) => t(`web.users.roles.${r}`)).join(', ') || '—'}
        {u.is_verified ? ` · ${t('web.users.verified')}` : ''}
      </span>
      {u.deleted_at ? (
        <>
          <span />
          <span className="alert bad">{t('web.users.deleted')}</span>
        </>
      ) : null}
      {u.suspended_at ? (
        <>
          <span />
          <span className="alert bad">{t('web.users.suspended')}</span>
        </>
      ) : null}
      {u.restricted_until && new Date(u.restricted_until) > new Date() ? (
        <>
          <span />
          <span className="alert bad">{t('web.users.restricted', { date: dateTime.format(new Date(u.restricted_until)) })}</span>
        </>
      ) : null}
      {roles.includes('admin') || u.deleted_at ? null : (
        <>
          <span />
          <div className="row">
            <button
              className="btn secondary"
              disabled={act.isPending}
              onClick={() => ask(isMod ? 'web.users.confirmRemoveModerator' : 'web.users.confirmMakeModerator') && act.mutate({ kind: 'moderator', userId: u.id, on: !isMod })}
            >
              {t(isMod ? 'web.users.removeModerator' : 'web.users.makeModerator')}
            </button>
            {u.is_verified ? (
              <button
                className="btn secondary"
                disabled={act.isPending}
                onClick={() => ask('web.users.confirmRemoveBadge') && act.mutate({ kind: 'verified', userId: u.id, on: false, note: '' })}
              >
                {t('web.users.removeBadge')}
              </button>
            ) : null}
            {u.suspended_at || u.restricted_until ? (
              <button className="btn secondary" disabled={act.isPending} onClick={() => ask('web.users.confirmReinstate') && act.mutate({ kind: 'reinstate', userId: u.id })}>
                {t('web.users.reinstate')}
              </button>
            ) : null}
          </div>
        </>
      )}
      {act.error ? (
        <>
          <span />
          <div className="alert bad">{errorMessage(act.error)}</div>
        </>
      ) : null}
    </div>
  );
}
