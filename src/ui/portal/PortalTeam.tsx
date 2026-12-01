import { useState } from 'react';
import type { FormEvent } from 'react';
import './portal-team.css';

export type PortalMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  projectIds?: string[];
};

type TeamAction = (
  action: string, fields: Record<string, unknown>,
) => Promise<{ token?: string; queued?: boolean }>;

export function PortalTeam({ members, projects, action }: {
  members: PortalMember[];
  projects: { id: string; name?: string }[];
  action: TeamAction;
}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [invite, setInvite] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const assignable = members.filter(member => member.active && member.role !== 'admin');

  async function save(name: string, fields: Record<string, unknown>, success: string) {
    if (busy) return false;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const result = await action(name, fields);
      if (result.token) {
        const url = new URL('/portal/invite', location.origin);
        url.hash = new URLSearchParams({ token: result.token }).toString();
        setInvite(url.href);
      }
      setNotice(result.queued ? 'Invitation email queued.' : success);
      setConfirm(null);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The change could not be saved.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>, name: string, success: string) {
    event.preventDefault();
    const form = event.currentTarget;
    if (await save(name, Object.fromEntries(new FormData(form)), success)) form.reset();
  }

  return <section className="portal-team" aria-labelledby="portal-team-title">
    <h2 id="portal-team-title">Team access</h2>
    {notice && <p role="status">{notice}</p>}
    {error && <p className="portal-alert error" role="alert">{error}</p>}
    <details>
      <summary>Invite a team member</summary>
      <form onSubmit={event => void submit(event, 'invite_user', 'Invitation ready to share.')}>
        <label className="portal-field"><span>Full name</span><input name="name" autoComplete="name" maxLength={200} required /></label>
        <label className="portal-field"><span>Work email</span><input name="email" type="email" autoComplete="email" maxLength={200} required /></label>
        <button className="portal-button primary" type="submit" disabled={busy}>Create invitation</button>
      </form>
      {invite && <div className="portal-team-invite">
        <label className="portal-field"><span>Private invitation link</span>
          <input value={invite} readOnly onFocus={event => event.currentTarget.select()} />
        </label>
        <button className="portal-button secondary" type="button" onClick={async () => {
          try {
            await navigator.clipboard.writeText(invite);
            setNotice('Invitation link copied.');
          } catch {
            setNotice('Select and copy the invitation link.');
          }
        }}>Copy invitation link</button>
      </div>}
    </details>
    {!!assignable.length && !!projects.length && <details>
      <summary>Manage project access</summary>
      <form onSubmit={event => void submit(event, 'assign_project_member', 'Project access updated.')}>
        <label className="portal-field"><span>Team member</span><select name="userId" required defaultValue="">
          <option value="" disabled>Choose a team member</option>
          {assignable.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}
        </select></label>
        <label className="portal-field"><span>Project</span><select name="projectId" required defaultValue="">
          <option value="" disabled>Choose a project</option>
          {projects.map(project => <option key={project.id} value={project.id}>{project.name || 'Project'}</option>)}
        </select></label>
        <label className="portal-field"><span>Access</span><select name="access">
          <option value="member">Project member</option>
          <option value="approver">Project approver</option>
          <option value="none">Remove project access</option>
        </select></label>
        <button className="portal-button primary" type="submit" disabled={busy}>Save access</button>
      </form>
    </details>}
    {!!members.length && <ul className="portal-team-list">
      {members.map(member => <li key={member.id}>
        <div><strong>{member.name}</strong><small>{member.email}</small></div>
        {confirm === member.id ? <div className="portal-team-actions">
          <button className="portal-button secondary" type="button" onClick={() => setConfirm(null)} disabled={busy}>Cancel</button>
          <button className="portal-button primary" type="button" onClick={() => void save('revoke_membership', { userId: member.id }, 'Workspace access removed.')} disabled={busy}>Confirm removal</button>
        </div> : member.role === 'admin' ? <small>Administrator</small> : member.active ?
          <button className="portal-button secondary" type="button" onClick={() => setConfirm(member.id)}>Remove access</button> : <small>Access removed</small>}
      </li>)}
    </ul>}
  </section>;
}
