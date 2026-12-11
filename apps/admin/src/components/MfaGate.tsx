import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { t } from '../lib/i18n';
import { supabase } from '../lib/supabase';
import { Loading } from './ui';

type State =
  | { step: 'loading' }
  | { step: 'ok' }
  | { step: 'verify'; factorId: string }
  | { step: 'enroll'; factorId: string; qr: string; secret: string }
  | { step: 'error'; message: string };

/**
 * Staff rights need a two-step verified session (aal2, migration 0070). First time: enroll a TOTP authenticator
 * with a QR code. Later sign-ins: enter the 6-digit code. Recovery: remove the factor in the Supabase dashboard.
 */
export function MfaGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ step: 'loading' });
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal.error) throw aal.error;
      if (aal.data.currentLevel === 'aal2') return setState({ step: 'ok' });
      const factors = await supabase.auth.mfa.listFactors();
      if (factors.error) throw factors.error;
      const verified = factors.data.totp[0];
      if (verified) return setState({ step: 'verify', factorId: verified.id });
      // Leftovers of an earlier, unfinished setup would block a new one.
      for (const f of factors.data.all.filter((x) => x.status === 'unverified')) await supabase.auth.mfa.unenroll({ factorId: f.id });
      const en = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Gezgin ${new Date().toISOString().slice(0, 10)}` });
      if (en.error) throw en.error;
      setState({ step: 'enroll', factorId: en.data.id, qr: en.data.totp.qr_code, secret: en.data.totp.secret });
    } catch (e) {
      setState({ step: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  };
  // Once per mount (StrictMode runs effects twice; two enrolments would race).
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void load();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (state.step !== 'verify' && state.step !== 'enroll') return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.mfa.challengeAndVerify({ factorId: state.factorId, code: code.trim() });
    setBusy(false);
    if (err) return setError(t('web.mfa.wrongCode'));
    setCode('');
    await load();
  };

  if (state.step === 'ok') return <>{children}</>;
  if (state.step === 'loading') return <div className="login"><Loading /></div>;
  return (
    <main className="login">
      <form className="card" onSubmit={(e) => void submit(e)}>
        <h1>{t(state.step === 'enroll' ? 'web.mfa.enrollTitle' : 'web.mfa.verifyTitle')}</h1>
        {state.step === 'error' ? (
          <div className="alert bad" role="alert">{t('web.mfa.failed', { message: state.message })}</div>
        ) : (
          <>
            <p className="muted small">{t(state.step === 'enroll' ? 'web.mfa.enrollBody' : 'web.mfa.verifyBody')}</p>
            {state.step === 'enroll' ? (
              <>
                <img src={state.qr} alt={t('web.mfa.qrAlt')} width={200} height={200} style={{ background: '#fff', padding: 8, borderRadius: 8 }} />
                <p className="muted small">{t('web.mfa.secret')} <code style={{ wordBreak: 'break-all' }}>{state.secret}</code></p>
              </>
            ) : null}
            <div className="field">
              <label htmlFor="mfa-code">{t('web.mfa.code')}</label>
              <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus />
            </div>
            {error ? <div className="alert bad" role="alert">{error}</div> : null}
            <button className="btn primary" type="submit" disabled={busy || code.length !== 6}>{t('web.mfa.submit')}</button>
          </>
        )}
        <button className="btn secondary" type="button" onClick={() => void supabase.auth.signOut()}>{t('web.nav.signOut')}</button>
      </form>
    </main>
  );
}
