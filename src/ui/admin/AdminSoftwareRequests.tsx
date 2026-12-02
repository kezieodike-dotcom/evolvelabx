import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowUpRight, ChevronDown, Inbox } from 'lucide-react';
import type { StaffRequest } from './staffApi';
import { errorMessage } from './staffApi';
import type { ClientTarget } from './AdminPortal';
import type { SoftwareRequest, SoftwareRequestSummary } from '../portal/softwareRequestTypes';
import { projectDate, softwareBriefLabels } from '../portal/softwareRequestTypes';
import './admin-software-requests.css';

type Workspace = { id: string; name: string };
type EmailStatus = { pending: number; failed: number; failedPrivateLinks: number };
const shortcutLabels = { ask: 'Ask a question', proposal: 'Prepare proposal', kickoff: 'Prepare kickoff', note: 'Write private note' };
const path = 'portal/software-requests';
const states = ['submitted', 'reviewing', 'needs_input', 'proposal', 'kickoff'];
const labels = {
  assign: 'Assign or schedule follow-up', note: 'Add a staff note', ask: 'Ask for more information', update: 'Publish a client update',
  proposal: 'Publish a proposal', close: 'Close request', kickoff: 'Start the project',
} as const;
type Action = keyof typeof labels;

function RequestForm({ item, workspaces, mutate }: {
  item: SoftwareRequest; workspaces: Workspace[]; mutate: (body: object) => Promise<boolean>;
}) {
  const [action, setAction] = useState<Action>('assign');
  const [busy, setBusy] = useState(false);
  const [orgId, setOrgId] = useState('');
  const currentProposal = item.proposals[0];
  const actions: Action[] = states.includes(item.status)
    ? ['assign', 'note', ...(['submitted', 'reviewing', 'needs_input'].includes(item.status) ? ['ask' as const] : []), 'update', 'proposal', 'close', ...(item.status === 'kickoff' ? ['kickoff' as const] : [])]
    : ['note'];
  const selection = actions.includes(action) ? action : actions[0];

  const shortcuts: Array<keyof typeof shortcutLabels> = item.status === 'kickoff' ? ['kickoff', 'note']
    : ['submitted', 'reviewing', 'needs_input'].includes(item.status) ? ['ask', 'proposal'] : [];

  function chooseAction(next: Action) {
    setAction(next);
    setOrgId('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const fields = Object.fromEntries(formData);
    const body = {
      ...fields, action: selection, version: item.version,
      confirmAuthority: formData.has('confirmAuthority'), proposalRevision: currentProposal?.revision,
      ...(selection === 'proposal' && { proposal: { kind: fields.kind, scope: fields.scope, assumptions: fields.assumptions, timing: fields.timing, terms: fields.terms } }),
    };
    setBusy(true);
    try {
      if (await mutate(body)) {
        form.reset();
        setOrgId('');
      }
    } finally { setBusy(false); }
  }

  return <form className="staff-software-form" onSubmit={submit} key={item.version}>
    <h4>Review actions</h4>
    {shortcuts.length > 0 && <div className="staff-review-shortcuts" role="group" aria-label="Common review actions">
      {shortcuts.map(name => <button key={name} type="button" aria-pressed={selection === name} disabled={busy}
        onClick={() => chooseAction(name)}>{shortcutLabels[name]}</button>)}
    </div>}
    <label className="field"><span id="staff-request-action-label">Request action</span><select aria-labelledby="staff-request-action-label" value={selection} disabled={busy} onChange={event => chooseAction(event.target.value as Action)}>
      {actions.map(name => <option key={name} value={name}>{labels[name]}</option>)}</select></label>
    {selection === 'assign' && <div className="staff-software-fields" key={selection}>
      <label className="field"><span>Owner or team</span><input name="owner" defaultValue={item.owner} required maxLength={160} /></label>
      <label className="field"><span>Follow-up date</span><input name="followUp" type="date" defaultValue={item.followUp} /></label>
    </div>}
    {['ask', 'note', 'update', 'close'].includes(selection) && <label className="field" key={selection}>
      <span>{selection === 'note' ? 'Staff note' : selection === 'close' ? 'Client-visible reason' : 'Message to the client'}</span>
      <textarea name="message" rows={4} maxLength={4000} required />
    </label>}
    {selection === 'proposal' && <div className="staff-software-fields" key={selection}>
      <label className="field"><span>Engagement type</span><select name="kind" defaultValue={currentProposal?.kind || 'Build'}><option>Build</option><option>Discovery</option></select></label>
      <label className="field"><span>Estimated timing</span><input name="timing" required maxLength={600} defaultValue={currentProposal?.timing} /></label>
      <label className="field"><span>Scope and deliverables</span><textarea name="scope" rows={3} required maxLength={4000} defaultValue={currentProposal?.scope} /></label>
      <label className="field"><span>Assumptions and scope boundaries</span><textarea name="assumptions" rows={3} maxLength={4000} defaultValue={currentProposal?.assumptions} /></label>
      <label className="field"><span>Commercial terms or approved reference</span><textarea name="terms" rows={3} required maxLength={4000} defaultValue={currentProposal?.terms} /></label>
    </div>}
    {selection === 'kickoff' && <div className="staff-software-fields" key={selection}>
      <label className="field"><span>Signed agreement reference</span><input name="agreement" required maxLength={200} /></label>
      <label className="field"><span>Delivery lead</span><input name="deliveryLead" required maxLength={160} /></label>
      <label className="field"><span>First milestone</span><input name="milestone" defaultValue="Discovery" required maxLength={200} /></label>
      {!item.orgId && <>
        <label className="field"><span>Workspace</span><select name="orgId" value={orgId} onChange={event => setOrgId(event.target.value)}>
          <option value="">Create a workspace</option>
          {workspaces.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
        </select></label>
        {orgId ? <p>The requester needs administrator access in this workspace before you can start the project.</p>
          : <label className="field"><span>Confirmed organisation name</span><input name="organizationName" defaultValue={item.organizationName} required maxLength={160} /></label>}
      </>}
      <label className="staff-software-check"><input name="confirmAuthority" type="checkbox" required />
        <span>I have confirmed the signed agreement, required commercial clearance and the requester’s authority.</span></label>
    </div>}
    <button className="button small" disabled={busy}>{busy ? 'Saving…' : labels[selection]}</button>
  </form>;
}

function StaffRequestDetail({ item, workspaces, mutate, onClient }: {
  item: SoftwareRequest; workspaces: Workspace[]; mutate: (body: object) => Promise<boolean>; onClient: (target: ClientTarget) => void;
}) {
  return <article className="staff-card staff-software-detail">
    <h3>{item.title}</h3>
    <p>{item.organizationName} · {item.reference}</p>
    {item.contact && <p>{item.contact.name} · {item.contact.email}</p>}
    {item.agreement && <p>Signed agreement {item.agreement}</p>}
    {item.projectId && item.orgId && <button className="button small" type="button" onClick={() => onClient({
      orgId: item.orgId!, id: item.projectId!, section: 'projects',
    })}>Open client project <ArrowUpRight size={15} aria-hidden="true" /></button>}
    <details open><summary>Submitted brief</summary>
      <dl>{softwareBriefLabels.filter(([key]) => item.brief[key]).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{item.brief[key]}</dd></div>)}</dl>
    </details>
    {item.proposals.length > 0 && <details><summary>Proposal versions</summary>{item.proposals.map(proposal => <dl key={proposal.revision}>
      <div><dt>{proposal.kind} · Version {proposal.revision}</dt><dd>{proposal.scope}</dd></div>
      {proposal.assumptions && <div><dt>Assumptions and scope boundaries</dt><dd>{proposal.assumptions}</dd></div>}
      <div><dt>Estimated timing</dt><dd>{proposal.timing}</dd></div>
      <div><dt>Terms</dt><dd>{proposal.terms}</dd></div>
    </dl>)}</details>}
    <details><summary>Activity and notes</summary><ul className="staff-software-activity">{item.activity.map(entry => <li key={entry.id}>
      <small>{entry.visibility === 'staff' ? 'Staff only · ' : ''}{entry.actor} · {projectDate(entry.createdAt)}{entry.proposalRevision > 0 && ' · Proposal ' + entry.proposalRevision}</small>
      <p>{entry.message}</p>
    </li>)}</ul></details>
    <RequestForm key={item.id} item={item} workspaces={workspaces} mutate={mutate} />
  </article>;
}

export function AdminSoftwareRequests({ request, onClient }: {
  request: StaffRequest; onClient: (target: ClientTarget) => void;
}) {
  const [items, setItems] = useState<SoftwareRequestSummary[]>();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [selected, setSelected] = useState('');
  const [detail, setDetail] = useState<SoftwareRequest>();
  const [reload, setReload] = useState(0);
  const [filter, setFilter] = useState('open');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState<EmailStatus>();
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    Promise.all([
      request<{ requests: SoftwareRequestSummary[]; email: EmailStatus }>(path, { signal: abort.signal }),
      request<{ organizations: Workspace[] }>('portal/organizations', { signal: abort.signal }),
    ]).then(([queue, orgs]) => {
      if (abort.signal.aborted) return;
      setItems(queue.requests);
      setEmail(queue.email);
      setWorkspaces(orgs.organizations);
    }).catch(cause => { if (!abort.signal.aborted) setError(errorMessage(cause)); });
    return () => abort.abort();
  }, [request, reload]);

  useEffect(() => {
    if (!selected) return;
    const abort = new AbortController();
    request<{ request: SoftwareRequest }>(path + '/' + selected, { signal: abort.signal })
      .then(result => { if (!abort.signal.aborted) setDetail(result.request); })
      .catch(cause => { if (!abort.signal.aborted) setError(errorMessage(cause)); });
    return () => abort.abort();
  }, [request, selected, reload]);

  async function mutate(body: object) {
    setError('');
    setNotice('');
    try {
      const result = await request<{ request: SoftwareRequest }>(path + '/' + selected, { body });
      setDetail(current => current?.id === result.request.id ? result.request : current);
      setItems(current => current?.map(item => item.id === result.request.id ? result.request : item));
      setNotice('Software request updated.');
      return true;
    } catch (cause) {
      setError(errorMessage(cause));
      return false;
    }
  }

  async function retryEmail() {
    setRetrying(true);
    setError('');
    try {
      const result = await request<{ queued: number; email: EmailStatus }>(path + '/email/retry', { body: {} });
      setEmail(result.email);
      setNotice(result.queued ? 'Failed request emails queued again.' : 'There are no failed request emails to retry.');
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setRetrying(false); }
  }

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', dateStyle: 'short' }).format(new Date());
  const isOpen = (item: SoftwareRequestSummary) => states.includes(item.status);
  const isOverdue = (item: SoftwareRequestSummary) => Boolean(isOpen(item) && item.followUp && item.followUp < today);
  const visible = items?.filter(item => filter === 'all' || (filter === 'open' && isOpen(item)) ||
    (filter === 'unassigned' && !item.owner && isOpen(item)) || (filter === 'overdue' && isOverdue(item)));
  return <section className="staff-software" aria-labelledby="staff-software-heading">
    <div className="staff-software-header"><h2 id="staff-software-heading">Software requests</h2>
      <button className="staff-card-link" onClick={() => { setError(''); setReload(count => count + 1); }}>Reload software requests</button>
    </div>
    <label className="field"><span>Show requests</span><select value={filter} onChange={event => setFilter(event.target.value)}>
      <option value="open">Open</option><option value="unassigned">Unassigned</option><option value="overdue">Overdue follow-up</option><option value="all">All requests</option>
    </select></label>
    {email && Boolean(email.pending || email.failed || email.failedPrivateLinks) && <div className="staff-software-mail">
      <span>{email.pending} emails pending · {email.failed} request emails failed</span>
      {email.failed > 0 && <button className="staff-card-link" onClick={() => void retryEmail()} disabled={retrying}>Retry failed request emails</button>}
      {email.failedPrivateLinks > 0 && <small>{email.failedPrivateLinks} verification or reset emails failed. The recipient can request a fresh link.</small>}
    </div>}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {!visible && !error && <p role="status">Loading software requests…</p>}
    {visible?.length === 0 && <p className="staff-software-empty"><Inbox size={20} aria-hidden="true" /> No matching software requests.</p>}
    {visible?.map(item => <article className="staff-card staff-software-item" key={item.id}>
      <button className="staff-queue-row" type="button" aria-expanded={selected === item.id} onClick={() => {
        setError(''); setNotice(''); setSelected(selected === item.id ? '' : item.id);
      }}>
        <span><strong>{item.title}</strong><small>{item.organizationName} · {item.reference}</small>
          <small>{item.owner || 'Unassigned'}{item.submittedAt && ' · Submitted ' + projectDate(item.submittedAt)}
            {item.followUp && (' · ' + (isOverdue(item) ? 'Overdue since ' : 'Follow up ') + projectDate(item.followUp))}</small></span>
        <span className="staff-status" data-status={item.status}>{item.statusLabel}</span>
        <ChevronDown size={17} className="staff-request-chevron" aria-hidden="true" />
      </button>
      {selected === item.id && (detail?.id === selected ? <StaffRequestDetail item={detail} workspaces={workspaces} mutate={mutate} onClient={onClient} />
        : !error && <p role="status">Loading request…</p>)}
    </article>)}
    {detail && selected === detail.id && !visible?.some(item => item.id === selected) && <StaffRequestDetail item={detail} workspaces={workspaces} mutate={mutate} onClient={onClient} />}
  </section>;
}
