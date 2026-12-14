import type { Session } from '@supabase/supabase-js';
import { useEffect, useState, type FormEvent } from 'react';
import { Loading } from './components/ui';
import { useContentReports, useDataRequests, useFeedbackList, useVerificationRequests, usePendingPhotos, usePendingVideos, usePlaceReports, useRoles, useSubmissions, useApprovedCount } from './lib/api';
import { t } from './lib/i18n';
import { match, useRoute } from './lib/router';
import { supabase } from './lib/supabase';
import { Dashboard } from './pages/Dashboard';
import { DataRequests } from './pages/DataRequests';
import { ClientErrors } from './pages/ClientErrors';
import { FeedbackDetail, FeedbackList } from './pages/Feedback';
import { PlaceReportDetail, PlaceReportList } from './pages/PlaceReports';
import { ContentReports } from './pages/ContentReports';
import { Videos } from './pages/Videos';
import { Logs } from './pages/Logs';
import { PhotoDetail, Photos } from './pages/Photos';
import { SubmissionDetail, Submissions } from './pages/Submissions';
import { Verifications } from './pages/Verifications';
import { Reviews } from './pages/Reviews';
import { Users } from './pages/Users';
import { AddPlace } from './pages/AddPlace';
import { Places } from './pages/Places';
import { Settings } from './pages/Settings';

export function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <div className="login"><Loading /></div>;
  if (!session) return <Login />;
  return <AdminGate userId={session.user.id} />;
}

function Login({ notice }: { notice?: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(notice ?? null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (err) setError(t('web.login.invalid'));
    setBusy(false);
  };
  return (
    <main className="login">
      <form className="card" onSubmit={(e) => void submit(e)}>
        <h1>{t('web.login.title')}</h1>
        <p className="muted small">{t('web.login.note')}</p>
        <div className="field">
          <label htmlFor="email">{t('web.login.email')}</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">{t('web.login.password')}</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error ? <div className="alert bad" role="alert">{error}</div> : null}
        <button className="btn primary" type="submit" disabled={busy}>{t('web.login.submit')}</button>
      </form>
    </main>
  );
}

function AdminGate({ userId }: { userId: string }) {
  const roles = useRoles(userId);
  useEffect(() => {
    if (roles.data && !roles.data.includes('admin')) void supabase.auth.signOut();
  }, [roles.data]);
  if (roles.isPending) return <div className="login"><Loading /></div>;
  if (!roles.data?.includes('admin')) return <Login notice={t('web.login.notAdmin')} />;
  return (
    <Shell />
  );
}

function Shell() {
  const route = useRoute();
  const pending = useSubmissions(['pending_review', 'in_review']);
  const bulkCount = pending.data?.filter((x) => !x.submitter_id).length;
  const userCount = pending.data?.filter((x) => !!x.submitter_id).length;
  const changes = useSubmissions(['changes_requested']);
  const approved = useApprovedCount();
  const photos = usePendingPhotos();
  const feedback = useFeedbackList('open');
  const reports = usePlaceReports('open');
  const videos = usePendingVideos();
  const contentReports = useContentReports('open');
  const verifications = useVerificationRequests('pending');
  const dataRequests = useDataRequests('open');

  const nav: { to: string; label: string; count?: number; active: boolean }[] = [
    { to: '/', label: t('web.nav.dashboard'), active: route.path === '/' },
    { to: '/submissions', label: t('web.nav.submissions'), count: userCount, active: route.path.startsWith('/submission') && !route.query.get('status') },
    { to: '/submissions?status=bulk', label: t('web.nav.bulk'), count: bulkCount, active: route.query.get('status') === 'bulk' },
    { to: '/submissions?status=changes', label: t('web.nav.changes'), count: changes.data?.filter((x) => !!x.submitter_id).length, active: route.query.get('status') === 'changes' },
    { to: '/submissions?status=bulkchanges', label: t('web.nav.bulkChanges'), count: changes.data?.filter((x) => !x.submitter_id).length, active: route.query.get('status') === 'bulkchanges' },
    { to: '/submissions?status=approved', label: t('web.nav.approved'), count: approved.data, active: route.query.get('status') === 'approved' },
    { to: '/photos', label: t('web.nav.photos'), count: photos.data?.length, active: route.path.startsWith('/photo') },
    { to: '/videos', label: t('web.nav.videos'), count: videos.data?.length, active: route.path === '/videos' },
    { to: '/content-reports', label: t('admin.contentReports.title'), count: contentReports.data?.length, active: route.path === '/content-reports' },
    { to: '/reports', label: t('web.nav.reports'), count: reports.data?.length, active: route.path.startsWith('/report') },
    { to: '/feedback', label: t('web.nav.feedback'), count: feedback.data?.length, active: route.path.startsWith('/feedback') },
    { to: '/data-requests', label: t('web.nav.dataRequests'), count: dataRequests.data?.length, active: route.path === '/data-requests' },
    { to: '/verifications', label: t('web.nav.verifications'), count: verifications.data?.length, active: route.path === '/verifications' },
    { to: '/reviews', label: t('web.nav.reviews'), active: route.path === '/reviews' },
    { to: '/add-place', label: t('web.nav.addPlace'), active: route.path === '/add-place' },
    { to: '/places', label: t('web.nav.places'), active: route.path === '/places' },
    { to: '/users', label: t('web.nav.users'), active: route.path === '/users' },
    { to: '/settings', label: t('web.nav.settings'), active: route.path === '/settings' },
    { to: '/client-errors', label: t('web.nav.clientErrors'), active: route.path === '/client-errors' },
    { to: '/logs', label: t('web.nav.logs'), active: route.path === '/logs' },
  ];

  let page;
  let p: Record<string, string> | null;
  if ((p = match('/submission/:id', route.path))) page = <SubmissionDetail id={p.id ?? ''} />;
  else if (route.path === '/submissions') page = <Submissions status={route.query.get('status') === 'changes' ? 'changes' : route.query.get('status') === 'approved' ? 'approved' : route.query.get('status') === 'bulk' ? 'bulk' : route.query.get('status') === 'bulkchanges' ? 'bulkchanges' : 'pending'} />;
  else if ((p = match('/photo/:id', route.path))) page = <PhotoDetail id={p.id ?? ''} />;
  else if (route.path === '/photos') page = <Photos />;
  else if ((p = match('/report/:id', route.path))) page = <PlaceReportDetail id={p.id ?? ''} />;
  else if (route.path === '/reports') page = <PlaceReportList />;
  else if (route.path === '/videos') page = <Videos />;
  else if (route.path === '/content-reports') page = <ContentReports />;
  else if ((p = match('/feedback/:id', route.path))) page = <FeedbackDetail id={p.id ?? ''} />;
  else if (route.path === '/feedback') page = <FeedbackList />;
  else if (route.path === '/logs') page = <Logs />;
  else if (route.path === '/client-errors') page = <ClientErrors />;
  else if (route.path === '/data-requests') page = <DataRequests />;
  else if (route.path === '/verifications') page = <Verifications />;
  else if (route.path === '/reviews') page = <Reviews />;
  else if (route.path === '/add-place') page = <AddPlace />;
  else if (route.path === '/places') page = <Places />;
  else if (route.path === '/users') page = <Users />;
  else if (route.path === '/settings') page = <Settings />;
  else page = <Dashboard />;

  return (
    <div className="layout">
      <nav className="sidebar" aria-label={t('web.fields.menu')}>
        <div className="brand">{t('web.appName')}</div>
        {nav.map((n) => (
          <a key={n.to} href={`#${n.to}`} className={`nav-link${n.active ? ' active' : ''}`} aria-current={n.active ? 'page' : undefined}>
            <span>{n.label}</span>
            {n.count ? <span className="count">{n.count}</span> : null}
          </a>
        ))}
        <div className="spacer" />
        <button className="btn ghost" onClick={() => void supabase.auth.signOut()}>{t('web.nav.signOut')}</button>
      </nav>
      <main className="main">
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
          <button
            className="btn ghost"
            style={{ padding: '4px 12px' }}
            onClick={() => {
              void (async () => {
                try {
                  const keys = await caches.keys();
                  await Promise.all(keys.map((k) => caches.delete(k)));
                } catch {
                  /* cache API unavailable */
                }
                const u = new URL(window.location.href);
                u.searchParams.set('r', String(Date.now()));
                window.location.replace(u.toString());
              })();
            }}
          >
            {t('web.nav.refresh')}
          </button>
        </div>
        {page}
      </main>
    </div>
  );
}
