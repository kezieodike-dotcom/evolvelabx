import { useEffect, useState } from 'react';
import { PenLine, ShieldCheck, UserRoundX, Users } from 'lucide-react';
import { StaffPageStats } from './StaffPageStats';
import { errorMessage, type Staff, type StaffAccess, type StaffRequest } from './staffApi';

type Settings = {
  roster: { email: string; assigned: string; role: string }[];
  activity: { actor: string; action: string; entity: string; created_at: string }[];
};
const labels: Record<string,string> = { admin: 'Administrator', editor: 'Editor', disabled: 'Access disabled' };
const accessMetrics = [
  { role: '', label: 'Staff accounts', tone: 'blue', icon: Users },
  { role: 'admin', label: 'Administrators', tone: 'mint', icon: ShieldCheck },
  { role: 'editor', label: 'Editors', tone: 'butter', icon: PenLine },
  { role: 'disabled', label: 'Disabled', tone: 'lavender', icon: UserRoundX },
] as const;

export function AdminSettings({ staff, access, request }: { staff: Staff; access: StaffAccess | null; request: StaffRequest }) {
  const [settings,setSettings] = useState<Settings | null>(null);
  const [error,setError] = useState('');
  const [attempt,setAttempt] = useState(0);
  const [roleFilter,setRoleFilter] = useState('');
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    request<Settings>('settings',{signal:controller.signal}).then(data => {
      if (!controller.signal.aborted) { setSettings(data); setError(''); }
    }).catch(cause => { if (!controller.signal.aborted) setError(errorMessage(cause)); });
    return () => controller.abort();
  },[request,attempt]);
  async function change(email: string,role: string) {
    if (!window.confirm('Set ' + email + ' to ' + labels[role] + '?')) return;
    setBusy(true);
    try {
      await request('settings/access',{body:{email,role}});
      setSettings(data => data && ({...data,roster:data.roster.map(row => row.email === email ? {...row,role} : row)}));
      setAttempt(a => a+1);
    } catch(cause) { setError(errorMessage(cause)); } finally { setBusy(false); }
  }
  const roster = settings?.roster || [];
  const visible = roster.filter(row => !roleFilter || row.role === roleFilter);
  return <section><div className="staff-page-heading"><h1 id="staff-settings-heading" tabIndex={-1}>Settings</h1></div>
    <StaffPageStats label="Staff access stats and filters" busy={!settings && !error}
      stats={accessMetrics.map(({ role, ...metric }) => ({
        ...metric, value: settings ? roster.filter(row => !role || row.role === role).length : null,
        selected: role === roleFilter, controls: 'staff-settings-roster', disabled: !settings,
        onClick: () => setRoleFilter(role),
      }))}
    />
    <section className="staff-card" id="staff-settings-roster"><h2>Staff access</h2><p>{access?.mode === 'cloudflare' ? 'Sign-in through Cloudflare Access.' : 'Local development sign-in. Staff email accounts are configured through Cloudflare Access.'}</p>
      <p>Editors prepare drafts. Administrators publish, manage enquiries and oversee client work.</p>
      {settings && !visible.length && <p className="staff-muted">{roleFilter ? 'No accounts with this access.' : 'No staff email accounts configured.'}</p>}
      {visible.map(row => <label className="field" key={row.email}>{row.email}<select value={row.role} disabled={busy || row.email === staff.email || !staff.email} onChange={e => void change(row.email,e.target.value)}>
        {(row.assigned === 'admin' ? ['admin','editor','disabled'] : ['editor','disabled']).map(role => <option key={role} value={role}>{labels[role]}</option>)}</select></label>)}</section>
    {error && <p role="alert">{error} <button onClick={() => setAttempt(a => a+1)}>Retry</button></p>}
    {!settings && !error && <p role="status">Loading settings…</p>}
    {settings && <section className="staff-card staff-directory-pages"><h2>Publishing and access history</h2>
      {settings.activity.length === 0 ? <p>No changes recorded yet.</p> : <ul className="staff-history-list">{settings.activity.map((row,i) => <li key={i}><div>
        <strong>{row.entity}</strong><small>{({'content.published':'Published','content.archived':'Archived','staff.access_changed':'Access changed'})[row.action]} · {row.actor} · {new Date(row.created_at).toLocaleString()}</small></div></li>)}</ul>}</section>}
  </section>;
}
