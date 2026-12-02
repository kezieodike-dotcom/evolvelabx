import { useEffect, useState } from 'react';
import { ChevronDown, LogOut } from 'lucide-react';
import { SiteLink } from '../SiteLink';
import './portal-account.css';

type AccountUser = { id: string; name: string; email: string };
export type AccountSettings = {
  user: AccountUser;
  notifications: { supportReplies: boolean; projectUpdates: boolean };
  sessions: { signedInAt: string | null; otherCount: number };
  googleConnected?: boolean;
  hasPassword?: boolean;
};
export type AccountMutation = 'profile' | 'password' | 'notifications' | 'sessions/revoke-others';

type SettingsProps = {
  user: AccountUser;
  load: (signal: AbortSignal) => Promise<AccountSettings>;
  save: (action: AccountMutation, fields: Record<string, unknown>) => Promise<AccountSettings>;
  onProfileSaved: (user: AccountUser) => void;
  logout: () => Promise<void>;
  canRecoverPassword: boolean;
  googleFeedback?: string;
  connectGoogle?: () => Promise<void>;
};

const savedMessages = {
  profile: 'Profile saved.',
  password: 'Password updated. Other sessions were signed out.',
  notifications: 'Email preferences saved.',
  'sessions/revoke-others': 'Other sessions were signed out.',
};

function Feedback({ error, text }: { error: boolean; text: string }) {
  return <p className={error ? 'portal-alert error' : 'portal-account-success'} role={error ? 'alert' : 'status'}>{text}</p>;
}

export function PortalAccountSettings({ user, load, save, onProfileSaved, logout, canRecoverPassword, googleFeedback, connectGoogle }: SettingsProps) {
  const [account, setAccount] = useState<AccountSettings>();
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [busy, setBusy] = useState<AccountMutation | 'logout' | 'google'>();
  const [googleError, setGoogleError] = useState('');
  const [confirmSessions, setConfirmSessions] = useState(false);
  const [notice, setNotice] = useState<{ action: AccountMutation; error: boolean; text: string }>();

  useEffect(() => {
    const request = new AbortController();
    load(request.signal).then(data => {
      if (!request.signal.aborted) setAccount(data);
    }).catch(cause => {
      if (!request.signal.aborted) setLoadError(cause instanceof Error ? cause.message : 'Account settings are unavailable.');
    });
    return () => request.abort();
  }, [load, loadAttempt]);

  async function submit(action: AccountMutation, fields: Record<string, unknown>) {
    if (busy) return false;
    setBusy(action);
    setNotice(undefined);
    try {
      const next = await save(action, fields);
      setAccount(next);
      if (action === 'profile') onProfileSaved(next.user);
      setNotice({ action, error: false, text: savedMessages[action] });
      return true;
    } catch (cause) {
      setNotice({ action, error: true, text: cause instanceof Error ? cause.message : 'The change could not be saved.' });
      return false;
    } finally { setBusy(undefined); }
  }

  const identity = account?.user ?? user;
  const initials = identity.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const otherCount = account?.sessions.otherCount ?? 0;
  const sessionCount = otherCount === 1 ? '1 other active session' : otherCount + ' other active sessions';
  const signedInAt = account?.sessions.signedInAt;

  return <div className="portal-personal-settings">
    <section className="portal-service-panel portal-personal-profile" aria-labelledby="portal-personal-profile">
      <div className="portal-profile-header">
        <div className="portal-profile-avatar" aria-hidden="true">{initials || 'C'}</div>
        <div>
          <p>Personal profile</p>
          <h2 id="portal-personal-profile">{identity.name}</h2>
          <span>{identity.email}</span>
        </div>
      </div>
      <details className="portal-settings-details">
        <summary>Edit profile <ChevronDown size={16} aria-hidden="true" /></summary>
        <form onSubmit={async event => {
          event.preventDefault();
          const form = event.currentTarget;
          if (await submit('profile', { name: new FormData(form).get('name') })) form.reset();
        }}>
          <label className="portal-field">
            <span>Display name</span>
            <input name="name" defaultValue={identity.name} key={identity.name} autoComplete="name" maxLength={120} required />
          </label>
          <div className="portal-signin-email"><span>Sign-in email</span><strong>{identity.email}</strong></div>
          {notice?.action === 'profile' && <Feedback {...notice} />}
          <button className="portal-button primary" disabled={Boolean(busy)}>{busy === 'profile' ? 'Saving…' : 'Save profile'}</button>
        </form>
      </details>
    </section>

    {loadError && <section className="portal-service-panel portal-account-load">
      <Feedback error text={loadError} />
      <button className="portal-button secondary" type="button" onClick={() => {
        setLoadError('');
        setLoadAttempt(value => value + 1);
      }}>Try again</button>
    </section>}

    {account && <section className="portal-service-panel portal-settings-panel" aria-labelledby="portal-security-heading">
      <h2 id="portal-security-heading">Security</h2>
      {connectGoogle && <details className="portal-settings-details" open={googleFeedback ? true : undefined}>
        <summary><span>Google sign-in {account.googleConnected && <small>Connected</small>}</span><ChevronDown size={16} aria-hidden="true" /></summary>
        <div className="portal-settings-content">
          <p className="portal-settings-hint">{account.googleConnected ? 'You can sign in to Evolve with your connected Google account.' : 'Use the Google account that matches your Evolve sign-in email.'}</p>
          {(googleError || googleFeedback) && <Feedback error text={googleError || googleFeedback || ''} />}
          {!account.googleConnected && <button className="portal-button secondary" type="button" disabled={Boolean(busy)} onClick={async () => {
            setBusy('google');
            setGoogleError('');
            try { await connectGoogle(); }
            catch (cause) {
              setGoogleError(cause instanceof Error ? cause.message : 'Could not connect to Google. Try again.');
              setBusy(undefined);
            }
          }}>{busy === 'google' ? 'Opening Google…' : 'Connect Google'}</button>}
        </div>
      </details>}
      {account.hasPassword === false ? canRecoverPassword && <div className="portal-settings-content">
        <SiteLink className="portal-button secondary" to="/portal/recover">Set an email password</SiteLink>
      </div> : <details className="portal-settings-details">
        <summary>Change password <ChevronDown size={16} aria-hidden="true" /></summary>
        <form onSubmit={async event => {
          event.preventDefault();
          const form = event.currentTarget;
          const fields = new FormData(form);
          const newPassword = fields.get('newPassword');
          if (newPassword !== fields.get('confirmation')) {
            setNotice({ action: 'password', error: true, text: 'The new passwords do not match.' });
            return;
          }
          if (await submit('password', { currentPassword: fields.get('currentPassword'), newPassword })) form.reset();
        }}>
          <label className="portal-field"><span>Current password</span><input name="currentPassword" type="password" autoComplete="current-password" required /></label>
          <label className="portal-field"><span>New password</span><input name="newPassword" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></label>
          <label className="portal-field"><span>Confirm new password</span><input name="confirmation" type="password" autoComplete="new-password" minLength={10} maxLength={128} required /></label>
          <p className="portal-settings-hint">Use 10 to 128 characters. Changing your password signs out other sessions.</p>
          {notice?.action === 'password' && <Feedback {...notice} />}
          <button className="portal-button primary" disabled={Boolean(busy)}>{busy === 'password' ? 'Updating…' : 'Update password'}</button>
        </form>
      </details>}
      <details className="portal-settings-details">
        <summary><span>Sessions <small>{sessionCount}</small></span><ChevronDown size={16} aria-hidden="true" /></summary>
        <div className="portal-settings-content">
          <div className="portal-current-session">
            <strong>Current session</strong>
            {signedInAt && <span>Signed in {new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(signedInAt))}</span>}
          </div>
          {otherCount > 0 && (confirmSessions ? <div className="portal-session-confirmation">
            <p className="portal-settings-hint">Your current session stays signed in.</p>
            <div>
              <button className="portal-button primary" type="button" disabled={Boolean(busy)} onClick={async () => {
                if (await submit('sessions/revoke-others', {})) setConfirmSessions(false);
              }}>Confirm sign-out</button>
              <button className="portal-button secondary" type="button" disabled={Boolean(busy)} onClick={() => setConfirmSessions(false)}>Cancel</button>
            </div>
          </div> : <button className="portal-button secondary" type="button" disabled={Boolean(busy)} onClick={() => setConfirmSessions(true)}>Sign out other sessions</button>)}
          {notice?.action === 'sessions/revoke-others' && <Feedback {...notice} />}
        </div>
      </details>
    </section>}

    {account && <section className="portal-service-panel portal-settings-panel" aria-labelledby="portal-notification-heading">
      <h2 id="portal-notification-heading">Notifications</h2>
      <details className="portal-settings-details">
        <summary>Email preferences <ChevronDown size={16} aria-hidden="true" /></summary>
        <form onSubmit={event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          void submit('notifications', { supportReplies: fields.has('supportReplies'), projectUpdates: fields.has('projectUpdates') });
        }}>
          <label className="portal-account-option">
            <span><strong>Support replies</strong><small>Replies and resolutions on your requests</small></span>
            <input name="supportReplies" type="checkbox" defaultChecked={account.notifications.supportReplies} />
          </label>
          <label className="portal-account-option">
            <span><strong>Project and feature updates</strong><small>Delivery reviews and updates on feature requests</small></span>
            <input name="projectUpdates" type="checkbox" defaultChecked={account.notifications.projectUpdates} />
          </label>
          {notice?.action === 'notifications' && <Feedback {...notice} />}
          <button className="portal-button primary" disabled={Boolean(busy)}>{busy === 'notifications' ? 'Saving…' : 'Save preferences'}</button>
        </form>
      </details>
    </section>}

    <button className="portal-button secondary portal-account-signout" type="button" disabled={Boolean(busy)} onClick={async () => {
      setBusy('logout');
      try { await logout(); }
      finally { setBusy(undefined); }
    }}><LogOut size={17} aria-hidden="true" />{busy === 'logout' ? 'Signing out…' : 'Sign out'}</button>
  </div>;
}
