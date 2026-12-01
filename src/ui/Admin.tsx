import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, Cloud, Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { Brand } from './Brand';
import { AdminWorkspace } from './admin/AdminWorkspace';
import { errorMessage, readStaffResponse, StaffApiError, staffRequest } from './admin/staffApi';
import type { Staff, StaffAccess, StaffRequest } from './admin/staffApi';
import './admin/admin.css';

function AdminSignIn({ access, notice, busy, onSignIn, onRetry }: {
  access: StaffAccess | null;
  notice: string;
  busy: boolean;
  onSignIn: (token: string) => Promise<void>;
  onRetry: () => void;
}) {
  const [token, setToken] = useState('');
  const [tokenVisible, setTokenVisible] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSignIn(token);
  }

  return <div className="staff-login">
    <header className="staff-login-brand">
      <Brand />
    </header>
    <section className="staff-login-panel" aria-labelledby="staff-login-heading">
      <div className="staff-login-inner">
        <div className="staff-login-icon"><LockKeyhole size={22} aria-hidden="true" /></div>
        <h1 id="staff-login-heading">Staff sign-in</h1>
        {access?.mode === 'cloudflare' && !busy && <>
          <p>Use your work account to open the admin workspace.</p>
          <a className="button primary staff-login-action" href={access.signInUrl}>
            <Cloud size={19} aria-hidden="true" /> Continue with Cloudflare <ArrowRight size={17} aria-hidden="true" />
          </a>
        </>}
        {access?.mode === 'local' && <>
          <p>Use the staff token from your local project setup.</p>
          <form className="staff-login-form" onSubmit={submit}>
            <div className="field staff-token-field">
              <label htmlFor="staff-token">Staff token</label>
              <div className="staff-token-control">
                <input id="staff-token" required type={tokenVisible ? 'text' : 'password'} value={token}
                  onChange={event => setToken(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
                <button type="button" className="staff-token-toggle" aria-label={tokenVisible ? 'Hide staff token' : 'Show staff token'}
                  onClick={() => setTokenVisible(previous => !previous)}>
                  {tokenVisible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                </button>
              </div>
            </div>
            {notice && <p role="alert" className="staff-feedback staff-feedback-error">{notice}</p>}
            <button className="button primary staff-login-action" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} aria-hidden="true" />
            </button>
          </form>
        </>}
        {access?.mode === 'unavailable' && <p>Staff sign-in is unavailable.</p>}
        {access?.mode !== 'local' && busy && <p role="status">Checking sign-in options…</p>}
        {access?.mode !== 'local' && notice && <p role="alert" className="staff-feedback staff-feedback-error">{notice}</p>}
        {!access && !busy && <button className="button subtle staff-login-action" onClick={onRetry}>Try again</button>}
      </div>
    </section>
  </div>;
}

export default function Admin() {
  const [access, setAccess] = useState<StaffAccess | null>(null);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [token, setToken] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const request = useMemo<StaffRequest>(() => {
    const fetchStaff = staffRequest(token);
    return async (path, options) => {
      try {
        return await fetchStaff(path, options);
      } catch (error) {
        if (!options?.signal?.aborted && error instanceof StaffApiError && (error.status === 401 || error.status === 503)) {
          setStaff(null);
          setToken('');
          setNotice(error.message);
        }
        throw error;
      }
    };
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const config = await readStaffResponse<StaffAccess>(await fetch('/api/staff-auth', { signal }));
        if (signal.aborted) return;
        setAccess(config);
        if (config.mode === 'cloudflare' && location.origin === new URL(config.signInUrl).origin) {
          try {
            const session = await staffRequest('')<Staff>('session', { signal });
            if (!signal.aborted) setStaff(session);
          } catch (error) {
            if (!(error instanceof StaffApiError && error.status === 401)) throw error;
          }
        }
      } catch (error) {
        if (!signal.aborted) setNotice(errorMessage(error));
      } finally {
        if (!signal.aborted) setBusy(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [attempt]);

  async function signIn(candidate: string) {
    setBusy(true);
    setNotice('');
    try {
      const session = await staffRequest(candidate)<Staff>('session');
      setToken(candidate);
      setStaff(session);
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    setToken('');
    setNotice('');
    setStaff(null);
  }

  if (!staff) return <AdminSignIn access={access} notice={notice} busy={busy} onSignIn={signIn} onRetry={() => {
    setNotice('');
    setBusy(true);
    setAttempt(previous => previous + 1);
  }} />;
  return <AdminWorkspace staff={staff} request={request} access={access} onSignOut={signOut} />;
}
