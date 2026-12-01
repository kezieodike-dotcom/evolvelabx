import { useCallback, useEffect, useRef, useState } from 'react';
import { Building2, ChevronRight, ClipboardList, FolderOpen, Headset, LayoutList, Plus, Users, X } from 'lucide-react';
import { PortalAdminForm } from './PortalAdminForm';
import { errorMessage } from './staffApi';
import type { StaffRequest } from './staffApi';
import './admin-portal.css';

type Org = { id: string; name: string; referralCode?: string };
type Milestone = { id: string; title: string; status: string; dueDate: string | null; statusReason?: string; deliverables?: {
  id: string; version: string; status: string; summary: string; reviews: { id: string; actor: string; decision: string; comment: string }[];
}[] };
type Project = {
  id: string; name: string; status: string; summary: string; milestones: Milestone[];
  lastUpdate?: { body: string; createdAt: string } | null;
  delivery?: { reason: string; nextAction: string; nextUpdate: string; handover: string; handoverUrl: string; warranty: string; revision: number } | null;
  originatingRequest?: { reference: string; agreement: string } | null;
};
type Message = { id: string; body: string; author: string; visibility?: string };
type Ticket = {
  id: string; title: string; status: string; description: string; kind: string;
  projectId?: string | null;
  channel: string; receivedAt?: string; impact: string; priority: string; assignee: string | null;
  nextUpdateAt: string | null; firstHumanResponseAt: string | null; responseDueAt?: string | null; messages: Message[];
  resolutionSummary: string | null; releaseNote: string | null;
  classification?: string; mergedInto?: string | null;
  affectedFeature?: string; affectedSystem?: string; steps?: string; device?: string; blockedUsers?: string;
  mergedSources?: { id: string; channel: string; receivedAt: string }[];
};
type Calendar = {
  opensAt: string; closesAt: string; workingDays: number[]; holidays: string[];
  responseMinutes: Partial<Record<'normal' | 'high' | 'critical', number | null>>;
};
type Feature = {
  id: string; projectId: string; title: string; description: string; status: string;
  decisionReason: string; proposedCost: string; proposedSchedule: string;
  messages?: Message[];
  milestoneId?: string | null; relatedTicketId?: string | null; changeOrderRef?: string; scopeRevision?: number;
};
type Member = { id?: string; userId?: string; name: string; email: string; role: string; active?: boolean | number };
type Plan = {
  planName: string; coverageStart: string | null; coverageEnd: string | null; coverageText: string;
  includedHours: number; includedVisits: number; hoursUsed: number; visitsUsed: number; timezone: string;
  phone?: string; email?: string; systems?: string[]; active?: boolean; paymentCleared?: boolean; calendar?: Calendar;
  primaryOwner?: string; backupContact?: string;
};
type Snapshot = {
  organizations: Org[]; organization?: Org; projects?: Project[]; tickets?: Ticket[];
  features?: Feature[]; servicePlan?: Plan | null; members?: Member[];
  notificationDelivery?: { pending: number; failed: number; handedOff: number };
  staffRole?: 'admin' | 'editor' | 'delivery' | 'support' | 'service' | 'finance';
  staffGrants?: { email: string; role: string; projectName?: string | null }[];
};
type Mutation = (action: string, values: Record<string, unknown>, message?: string) => Promise<boolean>;

const roles = [
  { value: 'member', label: 'Client member' },
  { value: 'admin', label: 'Client administrator' },
  { value: 'approver', label: 'Project approver' },
];
const milestoneStatuses = ['Planned', 'In progress', 'Blocked'];
const ticketStatuses = ['Received', 'In progress', 'Waiting for you', 'Waiting for vendor', 'Closed'];
const priorities = ['normal', 'high', 'critical'];
const classifications = [
  { value: 'delivery_defect', label: 'Delivery defect' },
  { value: 'warranty', label: 'Warranty issue' },
  { value: 'managed_support', label: 'Managed support' },
  { value: 'change_request', label: 'Change request' },
];
const featureStatuses = ['In review', 'Awaiting approval', 'Planned', 'Delivered', 'Deferred', 'Declined'];
const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const inputDate = (date?: string | null) => date?.slice(0, 10) || '';
const inputDateTime = (date?: string | null) => date && Number.isFinite(Date.parse(date))
  ? new Date(Date.parse(date) + 3_600_000).toISOString().slice(0, 16) : '';
const lagosTimestamp = (value: string) => value ? `${value}:00+01:00` : '';
const formatTime = (date: string) => new Date(date).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', timeZoneName: 'short' });
const choices = (items: { id: string; name: string }[]) => items.map(item => ({ value: item.id, label: item.name }));

async function downloadFile(request: StaffRequest, path: string, filename: string) {
  const url = URL.createObjectURL(await request<Blob>(path, { download: true }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function StaffAttachments({ orgId, entity, parentId, request }: {
  orgId: string; entity: 'ticket' | 'feature'; parentId: string; request: StaffRequest;
}) {
  const [files, setFiles] = useState<{ id: string; filename: string }[] | null>(null);
  const [error, setError] = useState('');
  const path = `portal/files/${orgId}/${entity}/${parentId}`;
  return <details className="staff-portal-disclosure" onToggle={event => {
    if (!event.currentTarget.open || files) return;
    setError('');
    void request<{ files: { id: string; filename: string }[] }>(path)
      .then(result => setFiles(result.files), cause => setError(errorMessage(cause)));
  }}>
    <summary>Attachments</summary>
    <div className="staff-portal-disclosure-body">
      {error ? <p role="alert">{error}</p> : files ? (files.length ? <ul className="staff-portal-list">
        {files.map(file => <li key={file.id}><button type="button" className="text-link" onClick={() => {
          void downloadFile(request, `${path}/${file.id}`, file.filename).catch(cause => setError(errorMessage(cause)));
        }}>{file.filename}</button></li>)}
      </ul> : <p>No attachments.</p>) : <p role="status">Loading attachments…</p>}
    </div>
  </details>;
}

function PortalPeople({ projects, members, busy, mutate }: { projects: Project[]; members: Member[]; busy: boolean; mutate: Mutation }) {
  const memberOptions = choices(members.flatMap(member => {
    const id = member.id || member.userId;
    return id && member.active !== false && member.active !== 0 ? [{ id, name: member.name }] : [];
  }));
  return <section className="staff-portal-panel" aria-label="Members">
    <h2>Members</h2>
    <PortalAdminForm title="Invite a client" busy={busy} label="Create invitation"
      fields={[{ name: 'name', label: 'Full name' }, { name: 'email', label: 'Email', type: 'email' },
        { name: 'role', label: 'Role', value: 'member', options: roles }]}
      onSubmit={values => mutate('invite_user', values, 'Invitation created.')} />
    {!!members.length && <ul className="staff-portal-list">{members.map(member => <li key={member.id || member.userId || member.email}>
      <details className="staff-portal-disclosure">
        <summary>{member.name} <small>{roles.find(role => role.value === member.role)?.label || member.role}</small></summary>
        <div className="staff-portal-disclosure-body">
          <p>{member.email}</p>
          {member.active !== false && member.active !== 0 && <button className="button subtle" type="button" disabled={busy}
            onClick={() => void mutate('revoke_membership', { userId: member.id || member.userId }, 'Access revoked.')}>Revoke access</button>}
        </div>
      </details>
    </li>)}</ul>}
    {!!projects.length && !!memberOptions.length && <PortalAdminForm title="Assign project access" busy={busy} label="Save access"
      fields={[{ name: 'projectId', label: 'Project', options: choices(projects) },
        { name: 'userId', label: 'Client', options: memberOptions },
        { name: 'access', label: 'Project access', value: 'member', options: [
          { value: 'member', label: 'Member' }, { value: 'approver', label: 'Approver' }, { value: 'none', label: 'Remove access' },
        ] }]}
      onSubmit={values => mutate('assign_project_member', values, 'Project access updated.')} />}
  </section>;
}

function PortalProjects({ projects, busy, mutate, onCreate }: { projects: Project[]; busy: boolean; mutate: Mutation; onCreate?: () => void }) {
  return <section className="staff-portal-panel" aria-label="Projects">
    <div className="staff-portal-section-heading">
      <h2>Projects</h2>
      {onCreate && <button type="button" className="button subtle staff-portal-add" disabled={busy} onClick={onCreate}>
        <Plus size={16} aria-hidden="true" /> New project
      </button>}
    </div>
    {!projects.length && <p className="staff-portal-empty">No projects for this organisation yet.</p>}
    <ul className="staff-portal-project-list">{projects.map(project => <li key={project.id}>
      <details id={'client-record-' + project.id} className="staff-portal-project">
        <summary>
          <span className="staff-portal-project-name"><FolderOpen size={18} aria-hidden="true" />{project.name}</span>
          {project.status && <small className="staff-status">{project.status}</small>}
          <ChevronRight className="staff-portal-project-chevron" size={17} aria-hidden="true" />
        </summary>
        <div className="staff-portal-disclosure-body">
          {project.summary && <p>{project.summary}</p>}
          {project.originatingRequest && <p>Software request {project.originatingRequest.reference} · Agreement {project.originatingRequest.agreement}</p>}
          {project.lastUpdate && <p>{project.lastUpdate.body}</p>}
          <PortalAdminForm title="Publish progress" busy={busy} label="Publish update"
            fields={[{ name: 'body', label: 'Client update', type: 'textarea' }]}
            onSubmit={values => mutate('publish_update', { projectId: project.id, ...values }, 'Progress published.')} />
          <details className="staff-portal-disclosure">
            <summary>Delivery status and handover</summary>
            <div className="staff-portal-disclosure-body">
              <PortalAdminForm key={project.delivery?.revision || 0} busy={busy} label="Save delivery details"
                fields={[{ name: 'status', label: 'Project status', value: project.status, options: ['In progress', 'Paused', 'Launched', 'Completed'] },
                  { name: 'reason', label: 'Reason for a pause or delay', value: project.delivery?.reason, optional: true },
                  { name: 'nextAction', label: 'What happens next', value: project.delivery?.nextAction, optional: true },
                  { name: 'nextUpdate', label: 'Next promised update', type: 'date', value: inputDate(project.delivery?.nextUpdate), optional: true },
                  { name: 'handover', label: 'What shipped and who owns it', type: 'textarea', value: project.delivery?.handover, optional: true },
                  { name: 'handoverUrl', label: 'Approved handover documentation link', type: 'url', value: project.delivery?.handoverUrl, optional: true },
                  { name: 'warranty', label: 'Warranty terms or support route', type: 'textarea', value: project.delivery?.warranty, optional: true }]}
                onSubmit={values => mutate('set_project_delivery', { projectId: project.id, revision: project.delivery?.revision || 0, ...values }, 'Delivery details published.')} />
            </div>
          </details>
          <PortalAdminForm title="Add a milestone" busy={busy} label="Create milestone"
            fields={[{ name: 'title', label: 'Milestone name' }, { name: 'dueDate', label: 'Target date', type: 'date', optional: true }]}
            onSubmit={values => mutate('create_milestone', { projectId: project.id, ...values }, 'Milestone created.')} />
          {project.milestones.map(milestone => <details id={'client-record-' + milestone.id} key={milestone.id} className="staff-portal-disclosure">
            <summary>{milestone.title} <small>{milestone.status}</small></summary>
            <div className="staff-portal-disclosure-body">
              {milestone.deliverables?.map(deliverable => <article key={deliverable.id} id={'client-record-' + deliverable.id} tabIndex={-1}>
                <h3>{deliverable.version} · {deliverable.status}</h3><p>{deliverable.summary}</p>
                {deliverable.reviews.map(review => <p key={review.id}><strong>{review.actor}</strong> · {review.decision.replaceAll('_',' ')}{review.comment && ' · ' + review.comment}</p>)}
              </article>)}
              <PortalAdminForm key={`${milestone.status}:${milestone.dueDate}`} title="Update milestone" busy={busy} label="Save milestone"
                fields={[{ name: 'status', label: 'Milestone status', value: milestone.status, options: Array.from(new Set([...milestoneStatuses, milestone.status])) },
                  { name: 'dueDate', label: 'Target date', type: 'date', value: inputDate(milestone.dueDate), optional: true },
                  { name: 'reason', label: 'Reason for a date change or blocker', value: milestone.statusReason, optional: true }]}
                onSubmit={values => mutate('update_milestone', { milestoneId: milestone.id, ...values }, 'Milestone updated.')} />
              <PortalAdminForm title="Submit deliverable for review" busy={busy} label="Send for review"
                fields={[{ name: 'version', label: 'Version' }, { name: 'summary', label: 'What the client should review', type: 'textarea' },
                  { name: 'url', label: 'Deliverable link', type: 'url', optional: true }]}
                onSubmit={values => mutate('submit_deliverable', { milestoneId: milestone.id, ...values }, 'Deliverable sent for review.')} />
            </div>
          </details>)}
        </div>
      </details>
    </li>)}</ul>
  </section>;
}

function PortalTickets({ orgId, request, projects, tickets, members, busy, mutate }: {
  orgId: string; request: StaffRequest; projects: Project[]; tickets: Ticket[]; members: Member[]; busy: boolean; mutate: Mutation;
}) {
  const [filter, setFilter] = useState('open');
  const [assignee, setAssignee] = useState('');
  const [intakeId, setIntakeId] = useState(() => crypto.randomUUID());
  const replyIds = useRef(new Map<string, string>());
  const owners = [...new Set(tickets.flatMap(ticket => ticket.assignee ? [ticket.assignee] : []))].sort();
  const visible = tickets.filter(ticket => (!assignee || ticket.assignee === assignee) && (filter === 'all' || (filter === 'open' && ticket.status !== 'Closed') ||
    (filter === 'overdue' && ticket.status !== 'Closed' && ticket.nextUpdateAt && Date.parse(ticket.nextUpdateAt) < Date.now()) ||
    (filter === 'critical' && ticket.status !== 'Closed' && ticket.priority === 'critical')));
  const contacts = choices(members.flatMap(member => {
    const id = member.id || member.userId;
    return id && member.active !== false && member.active !== 0 ? [{ id, name: member.name }] : [];
  }));
  return <section className="staff-portal-panel" aria-label="Support queue">
    <div className="staff-portal-inline"><h2>Support queue</h2><label className="field">Filter tickets
      <select value={filter} onChange={event => setFilter(event.target.value)}>
        <option value="open">Open tickets</option><option value="overdue">Overdue updates</option>
        <option value="critical">Critical tickets</option><option value="all">All tickets</option>
      </select>
    </label><label className="field">Assigned to
      <select value={assignee} onChange={event => setAssignee(event.target.value)}>
        <option value="">All owners</option>
        {owners.map(owner => <option key={owner} value={owner}>{owner}</option>)}
      </select>
    </label></div>
    {!!contacts.length && <PortalAdminForm title="Log a client request" busy={busy} label="Create ticket"
      fields={[{ name: 'requesterId', label: 'Verified client contact', options: contacts },
        { name: 'projectId', label: 'Project for a bug', options: choices(projects), optional: true },
        { name: 'channel', label: 'Original channel', value: 'email', options: ['email', 'phone', 'whatsapp'] },
        { name: 'receivedAt', label: 'Originally received at (West Africa time)', type: 'datetime-local', optional: true },
        { name: 'sourceReceiptId', label: 'Original receipt reference', optional: true },
        { name: 'title', label: 'Title' }, { name: 'description', label: 'What happened', type: 'textarea' },
        { name: 'impact', label: 'Business impact' }]}
      onSubmit={async values => {
        const saved = await mutate('create_ticket', {
          ...values, receivedAt: lagosTimestamp(values.receivedAt),
          requestId: values.sourceReceiptId.trim() || intakeId,
        }, 'Client request recorded.');
        if (saved) setIntakeId(crypto.randomUUID());
        return saved;
      }} />}
    {!visible.length && <p>No tickets match this view.</p>}
    <ul className="staff-portal-list">{visible.map(ticket => <li key={ticket.id}>
      <details id={'client-record-' + ticket.id} className="staff-portal-disclosure">
        <summary>{ticket.title} <small>{ticket.id} · {ticket.status}</small></summary>
        <div className="staff-portal-disclosure-body">
          <p>{ticket.description}</p><p><strong>Impact</strong> {ticket.impact}</p>
          {ticket.affectedFeature && <p><strong>Affected feature</strong> {ticket.affectedFeature}</p>}
          {ticket.affectedSystem && <p><strong>Affected system</strong> {ticket.affectedSystem}</p>}
          {ticket.steps && <p><strong>Steps to reproduce</strong> {ticket.steps}</p>}
          {ticket.device && <p><strong>Device or browser</strong> {ticket.device}</p>}
          {ticket.blockedUsers && <p><strong>Who is blocked</strong> {ticket.blockedUsers}</p>}
          {ticket.receivedAt && <p><strong>Original intake</strong> {ticket.channel} · {formatTime(ticket.receivedAt)}</p>}
          {ticket.mergedInto && <p><strong>Merged into</strong> {ticket.mergedInto}</p>}
          {!!ticket.mergedSources?.length && <ul className="staff-portal-list" aria-label="Merged receipts">
            {ticket.mergedSources.map(source => <li key={source.id}>{source.id} · {source.channel} · {formatTime(source.receivedAt)}</li>)}
          </ul>}
          <p><strong>First human response</strong> {ticket.firstHumanResponseAt ? formatTime(ticket.firstHumanResponseAt) : 'Awaiting response'}</p>
          {ticket.responseDueAt && <p><strong>First response due</strong> {formatTime(ticket.responseDueAt)}</p>}
          {ticket.nextUpdateAt && <p><strong>Next update</strong> {formatTime(ticket.nextUpdateAt)}</p>}
          <StaffAttachments orgId={orgId} entity="ticket" parentId={ticket.id} request={request} />
          {ticket.messages.length > 0 && <ul className="staff-portal-list" aria-label="Ticket history">{ticket.messages.map(message => <li key={message.id}>
            <strong>{message.author}</strong>{message.visibility === 'internal' ? ' · Internal note' : ''} <span>{message.body}</span>
          </li>)}</ul>}
          <PortalAdminForm key={`${ticket.status}:${ticket.assignee}:${ticket.nextUpdateAt}`} title="Triage and assignment" busy={busy} label="Save triage"
            fields={[{ name: 'status', label: 'Ticket status', value: ticket.status, options: Array.from(new Set([...ticketStatuses, ticket.status])) },
              { name: 'priority', label: 'Priority', options: priorities, value: ticket.priority },
              { name: 'classification', label: 'Scope classification', options: classifications,
                value: ticket.classification || (ticket.kind === 'bug' ? 'delivery_defect' : 'managed_support') },
              { name: 'assigneeName', label: 'Accountable staff owner', value: ticket.assignee || '', optional: true },
              { name: 'nextUpdateAt', label: 'Next update (West Africa time)', type: 'datetime-local', value: inputDateTime(ticket.nextUpdateAt), optional: true }]}
            onSubmit={values => mutate('assign_ticket', { ticketId: ticket.id, ...values, nextUpdateAt: lagosTimestamp(values.nextUpdateAt) }, 'Triage saved.')} />
          <PortalAdminForm title="Add a reply or note" busy={busy} label="Save message"
            fields={[{ name: 'visibility', label: 'Visibility', value: 'public', options: [
              { value: 'public', label: 'Client reply' }, { value: 'internal', label: 'Internal note' }] },
              { name: 'message', label: 'Message', type: 'textarea' }]}
            onSubmit={async ({ visibility, message }) => {
              const key = JSON.stringify([ticket.id, visibility, message]);
              const requestId = replyIds.current.get(key) || crypto.randomUUID();
              replyIds.current.set(key, requestId);
              const saved = await mutate(visibility === 'internal' ? 'add_ticket_note' : 'reply_ticket',
                { ticketId: ticket.id, message, requestId }, 'Message saved.');
              if (saved) replyIds.current.delete(key);
              return saved;
            }} />
          {!!contacts.length && <PortalAdminForm title="Share this conversation" busy={busy} label="Save access"
            fields={[{ name: 'userId', label: 'Client contact', options: contacts },
              { name: 'access', label: 'Conversation access', options: [{ value: 'add', label: 'Add participant' }, { value: 'remove', label: 'Remove participant' }] }]}
            onSubmit={({ userId, access }) => mutate(access === 'add' ? 'add_ticket_participant' : 'remove_ticket_participant',
              { ticketId: ticket.id, userId }, 'Conversation access updated.')} />}
          <PortalAdminForm title="Publish a fix or resolution" busy={busy} label="Send for verification"
            fields={[{ name: 'resolutionSummary', label: 'Resolution and steps to verify', type: 'textarea' },
              { name: 'releaseNote', label: 'Release or location', optional: true }]}
            onSubmit={values => mutate('resolve_ticket', { ticketId: ticket.id, ...values }, 'Resolution published.')} />
          <PortalAdminForm title="Log support effort" busy={busy} label="Record effort"
            fields={[{ name: 'minutes', label: 'Minutes', type: 'number' }, { name: 'engineer', label: 'Engineer' },
              { name: 'approved', label: 'Charge to allowance', value: 'no', options: [
                { value: 'no', label: 'Unapproved' }, { value: 'yes', label: 'Approved' }] }]}
            onSubmit={values => mutate('record_effort', { ...values, ticketId: ticket.id, minutes: Number(values.minutes), approved: values.approved === 'yes' }, 'Effort recorded.')} />
          {!ticket.mergedInto && tickets.some(candidate => candidate.id !== ticket.id && !candidate.mergedInto) &&
            <PortalAdminForm title="Merge a duplicate" busy={busy} label="Merge receipt"
              fields={[{ name: 'sourceTicketId', label: 'Duplicate ticket', options: tickets.filter(candidate => candidate.id !== ticket.id && !candidate.mergedInto)
                .map(candidate => ({ value: candidate.id, label: `${candidate.id} · ${candidate.title}` })) }]}
              onSubmit={values => mutate('merge_ticket', { ...values, canonicalTicketId: ticket.id }, 'Receipt added to this ticket.')} />}
        </div>
      </details>
    </li>)}</ul>
  </section>;
}

function PortalFeatures({ orgId, request, features, projects, tickets, busy, mutate }: {
  orgId: string; request: StaffRequest; features: Feature[]; projects: Project[]; tickets: Ticket[]; busy: boolean; mutate: Mutation;
}) {
  return <section className="staff-portal-panel" aria-label="Feature requests">
    <h2>Feature requests</h2>
    {!features.length && <p>No feature requests yet.</p>}
    <ul className="staff-portal-list">{features.map(feature => {
      const milestones = projects.find(project => project.id === feature.projectId)?.milestones || [];
      const relatedIssues = tickets.filter(ticket => ticket.projectId === feature.projectId && ticket.kind === 'bug');
      return <li key={feature.id}><details id={'client-record-' + feature.id} className="staff-portal-disclosure">
        <summary>{feature.title} <small>{feature.status}</small></summary>
        <div className="staff-portal-disclosure-body">
          <p>{feature.description}</p>
          <StaffAttachments orgId={orgId} entity="feature" parentId={feature.id} request={request} />
          {!!feature.messages?.length && <ul className="staff-portal-list" aria-label="Feature conversation">
            {feature.messages.map(message => <li key={message.id}><strong>{message.author}</strong> <span>{message.body}</span></li>)}
          </ul>}
          <PortalAdminForm title="Ask for clarification" busy={busy} label="Send reply"
            fields={[{ name: 'message', label: 'Message for the client', type: 'textarea' }]}
            onSubmit={values => mutate('reply_feature', { featureId: feature.id, ...values }, 'Feature reply sent.')} />
          <PortalAdminForm key={feature.scopeRevision ?? feature.status} title="Review request" busy={busy} label="Save decision"
            fields={[{ name: 'status', label: 'Request status', value: feature.status, options: Array.from(new Set([feature.status, ...featureStatuses])) },
              { name: 'decisionReason', label: 'Decision or scope of proposed work', type: 'textarea', value: feature.decisionReason, optional: true },
              { name: 'proposedCost', label: 'Proposed price', value: feature.proposedCost, optional: true },
              { name: 'proposedSchedule', label: 'Schedule impact', value: feature.proposedSchedule, optional: true },
              { name: 'milestoneId', label: 'Delivery milestone', value: feature.milestoneId || '', options: milestones.map(item => ({ value: item.id, label: item.title })), optional: true },
              { name: 'relatedTicketId', label: 'Related bug', value: feature.relatedTicketId || '', options: relatedIssues.map(ticket => ({ value: ticket.id, label: ticket.title })), optional: true },
              { name: 'changeOrderRef', label: 'Signed change order reference', value: feature.changeOrderRef, optional: true }]}
            onSubmit={values => mutate('set_feature_scope', { featureId: feature.id, expectedRevision: feature.scopeRevision, ...values }, 'Feature request updated.')} />
        </div>
      </details></li>;
    })}</ul>
  </section>;
}

function PortalService({ plan, busy, mutate, exportReport, role }: { plan?: Plan | null; busy: boolean; mutate: Mutation; exportReport: (month: string) => void; role?: Snapshot['staffRole'] }) {
  const calendar = plan?.calendar;
  const [reportMonth, setReportMonth] = useState('');
  return <section className="staff-portal-panel" aria-label="Service plan">
    <h2>Service plan</h2>
    {plan && <p>{plan.hoursUsed} of {plan.includedHours} hours used · {plan.visitsUsed} of {plan.includedVisits} visits used</p>}
    <div className="staff-portal-inline">
      <label className="field">Report month<input type="month" value={reportMonth} onChange={event => setReportMonth(event.target.value)} /></label>
      <button className="button subtle" type="button" onClick={() => exportReport(reportMonth)}>Download monthly report</button>
    </div>
    {role !== 'finance' && <PortalAdminForm key={JSON.stringify(plan || null)} busy={busy} label="Save coverage"
      fields={[{ name: 'planName', label: 'Plan name', value: plan?.planName },
        { name: 'coverageStart', label: 'Service starts', type: 'date', value: inputDate(plan?.coverageStart), optional: true },
        { name: 'coverageEnd', label: 'Service ends', type: 'date', value: inputDate(plan?.coverageEnd), optional: true },
        { name: 'includedHours', label: 'Included hours', type: 'number', value: plan?.includedHours ?? 0 },
        { name: 'includedVisits', label: 'Included visits', type: 'number', value: plan?.includedVisits ?? 0 },
        { name: 'timezone', label: 'Time zone', value: plan?.timezone || 'Africa/Lagos' },
        { name: 'opensAt', label: 'Coverage opens', type: 'time', value: calendar?.opensAt || '09:00' },
        { name: 'closesAt', label: 'Coverage closes', type: 'time', value: calendar?.closesAt || '18:00' },
        { name: 'workingDays', label: 'Staffed days, abbreviated', value: (calendar?.workingDays || [1, 2, 3, 4, 5]).map(day => dayNames[day]).join(', ') },
        { name: 'holidays', label: 'Holidays (year-month-day, separated by commas)', value: calendar?.holidays.join(', '), optional: true },
        { name: 'normalMinutes', label: 'Normal response target (minutes)', type: 'number', value: calendar?.responseMinutes.normal ?? '', optional: true },
        { name: 'highMinutes', label: 'High response target (minutes)', type: 'number', value: calendar?.responseMinutes.high ?? '', optional: true },
        { name: 'criticalMinutes', label: 'Critical response target (minutes)', type: 'number', value: calendar?.responseMinutes.critical ?? '', optional: true },
        { name: 'coverageText', label: 'Contracted coverage hours', value: plan?.coverageText },
        { name: 'phone', label: 'Support phone', value: plan?.phone, optional: true },
        { name: 'email', label: 'Support email', type: 'email', value: plan?.email, optional: true },
        { name: 'primaryOwner', label: 'On-duty owner for critical cases', value: plan?.primaryOwner, optional: true },
        { name: 'backupContact', label: 'Backup escalation contact', value: plan?.backupContact, optional: true },
        { name: 'systems', label: 'Covered systems, separated by commas', value: plan?.systems?.join(', '), optional: true }]}
      onSubmit={values => {
        const { opensAt, closesAt, workingDays, holidays, normalMinutes, highMinutes, criticalMinutes, ...fields } = values;
        return mutate('set_service_plan', {
          ...fields,
          active: plan?.paymentCleared || false,
          systems: fields.systems.split(',').map(value => value.trim()).filter(Boolean),
          calendar: {
            timezone: fields.timezone,
            opensAt,
            closesAt,
            workingDays: workingDays.split(',').map(value => dayNames.findIndex(day => day.toLowerCase() === value.trim().toLowerCase())),
            holidays: holidays.split(',').map(value => value.trim()).filter(Boolean),
            responseMinutes: { normal: normalMinutes, high: highMinutes, critical: criticalMinutes },
          },
        }, 'Service plan updated.');
      }} />}
    {(role === 'finance' || role === 'admin') && <PortalAdminForm title="Verify pilot payment" busy={busy} label="Record payment decision"
      fields={[{ name: 'paymentReference', label: 'Payment reference' },
        { name: 'cleared', label: 'Payment decision', value: plan?.paymentCleared ? 'yes' : 'no', options: [
          { value: 'no', label: 'Pending or failed' }, { value: 'yes', label: 'Cleared' }] }]}
      onSubmit={values => mutate('verify_service_payment', { paymentReference: values.paymentReference, cleared: values.cleared === 'yes' }, 'Payment decision recorded.')} />}
  </section>;
}

const sections = [
  { key: 'projects', label: 'Projects', Icon: LayoutList },
  { key: 'support', label: 'Support', Icon: Headset },
  { key: 'features', label: 'Features', Icon: ClipboardList },
  { key: 'people', label: 'People', Icon: Users },
  { key: 'service', label: 'Service plan', Icon: Building2 },
] as const;
const delegatedSections = {
  editor: [],
  delivery: ['projects', 'features'],
  support: ['support'],
  service: ['support', 'service'],
  finance: ['service'],
} satisfies Record<Exclude<NonNullable<Snapshot['staffRole']>, 'admin'>, string[]>;

export type ClientTarget = { orgId: string; id: string; milestoneId?: string; deliverableId?: string; section: 'projects' | 'support' | 'features' };
export function AdminPortal({ request, publicOrigin, target }: { request: StaffRequest; publicOrigin: string; target?: ClientTarget | null }) {
  const [workspace, setWorkspace] = useState<Snapshot | null>(null);
  const [orgId, setOrgId] = useState(target?.orgId || '');
  const [section, setSection] = useState<typeof sections[number]['key']>(target?.section || 'projects');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [invite, setInvite] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [creation, setCreation] = useState<'organisation' | 'project' | null>(null);
  const creationDialog = useRef<HTMLDialogElement>(null);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    if (!creation) return;
    const dialog = creationDialog.current;
    dialog?.showModal();
    dialog?.querySelector('input')?.focus();
  }, [creation]);

  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    const query = orgId ? `?orgId=${encodeURIComponent(orgId)}` : '';
    request<Snapshot>(`portal/workspace${query}`, { signal: abort.signal }).then(result => {
      if (abort.signal.aborted) return;
      setWorkspace(result);
      if (!orgId && result.organizations.length) setOrgId(result.organizations[0].id);
    }).catch(cause => { if (!abort.signal.aborted) setError(errorMessage(cause)); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [orgId, request, revision]);

  useEffect(() => {
    if (!target || workspace?.organization?.id !== target.orgId) return;
    const item = document.getElementById('client-record-' + target.id);
    if (item instanceof HTMLDetailsElement) {
      item.open = true;
      const milestone = document.getElementById('client-record-' + target.milestoneId);
      if (milestone instanceof HTMLDetailsElement) milestone.open = true;
      const focus = document.getElementById('client-record-' + target.deliverableId) || item.querySelector('summary') || item;
      focus.focus({ preventScroll: true });
      focus.scrollIntoView({ block: 'start' });
    }
  }, [target, workspace?.organization?.id]);

  const mutate: Mutation = async (action, values, message = 'Change saved.') => {
    if (busy) return false;
    setBusy(true);
    setError(''); setNotice('');
    if (action === 'invite_user') setInvite('');
    try {
      const result = await request<{ organization?: Org; token?: string; queued?: boolean }>('portal/actions', { body: { orgId, action, ...values } });
      if (result.organization) setOrgId(result.organization.id);
      if (result.token) setInvite(`${publicOrigin}/portal/invite#token=${encodeURIComponent(result.token)}`);
      setNotice(result.queued ? 'Invitation email queued.' : message);
      refresh();
      return true;
    } catch (cause) {
      setError(errorMessage(cause));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const selected = workspace?.organization?.id === orgId && orgId ? workspace : null;
  const projects = selected?.projects || [];
  const members = selected?.members || [];
  const role = workspace?.staffRole || 'editor';
  const tabs = role === 'admin' ? sections : sections.filter(tab => (delegatedSections[role] as string[]).includes(tab.key));
  const activeSection = tabs.some(tab => tab.key === section) ? section : tabs[0]?.key;
  const counts = {
    projects: projects.length,
    support: selected?.tickets?.filter(ticket => ticket.status !== 'Closed').length ?? 0,
    features: selected?.features?.length ?? 0,
    people: members.filter(member => member.active !== false && member.active !== 0).length,
    service: selected?.servicePlan ? (selected.servicePlan.active ? 'Active' : 'Inactive') : 'Not set',
  };
  const countDescriptions = { ...counts, support: `${counts.support} open tickets`, people: `${counts.people} active members` };

  function startCreation(kind: NonNullable<typeof creation>) {
    setError('');
    setCreation(kind);
  }

  return <section className="staff-portal" aria-labelledby="staff-portal-heading">
    <div className="staff-page-heading staff-portal-header">
      <h1 id="staff-portal-heading" tabIndex={-1}>Clients</h1>
      {role === 'admin' && <button type="button" className="button primary staff-portal-add" disabled={busy}
        onClick={() => startCreation('organisation')}><Plus size={16} aria-hidden="true" /> New organisation</button>}
    </div>
    {!!workspace?.organizations.length && <label className="field staff-portal-org">
      Client organisation
      <select value={orgId} disabled={busy} onChange={event => {
        setOrgId(event.target.value); setInvite(''); setNotice(''); setError('');
      }}>
        {workspace.organizations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
      </select>
    </label>}
    {selected && <nav className="staff-portal-nav" aria-label="Client operations" aria-busy={loading}>
      {tabs.map(({ key, label, Icon }) => <button type="button" key={key}
        aria-label={label} aria-description={String(countDescriptions[key])} aria-controls="staff-client-operations"
        aria-current={activeSection === key ? 'page' : undefined} onClick={() => setSection(key)}>
        <Icon size={16} aria-hidden="true" /><span>{label}</span>
        <small aria-hidden="true">{counts[key]}</small>
      </button>)}
    </nav>}
    {error && !creation && <p className="staff-feedback" role="alert">{error} <button type="button" className="text-link" onClick={() => { setError(''); refresh(); }}>Reload workspace</button></p>}
    {notice && <p className="staff-feedback" role="status">{notice}</p>}
    {loading && !selected && <p role="status">Loading client workspace…</p>}
    {!loading && !error && !workspace?.organizations.length && <p className="staff-portal-empty">No client organisations yet.</p>}
    <dialog ref={creationDialog} className="staff-client-dialog" aria-labelledby="staff-client-dialog-title"
      onCancel={event => { if (busy) event.preventDefault(); else setError(''); }}
      onClose={() => setCreation(null)}>
      {creation && <>
        <div className="staff-portal-section-heading">
          <h2 id="staff-client-dialog-title">{creation === 'organisation' ? 'New organisation' : 'New project'}</h2>
          <button type="button" className="staff-icon-button" aria-label="Close" disabled={busy}
            onClick={() => { setError(''); creationDialog.current?.close(); }}><X size={18} aria-hidden="true" /></button>
        </div>
        {error && <p className="staff-feedback staff-feedback-error" role="alert">{error}</p>}
        {creation === 'organisation' ? <PortalAdminForm busy={busy} label="Create organisation"
          fields={[{ name: 'name', label: 'Organisation name' }]} onSubmit={async values => {
            const created = await mutate('create_organization', values, 'Organisation created.');
            if (created) {
              setSection('projects');
              setInvite('');
              creationDialog.current?.close();
            }
            return created;
          }} />
          : <PortalAdminForm busy={busy} label="Create project"
            fields={[{ name: 'name', label: 'Project name' }, { name: 'ownerName', label: 'Delivery lead' },
              { name: 'targetDate', label: 'Target date', type: 'date', optional: true },
              { name: 'summary', label: 'Client summary', type: 'textarea', optional: true }]}
            onSubmit={async values => {
              const created = await mutate('create_project', values, 'Project created.');
              if (created) creationDialog.current?.close();
              return created;
            }} />}
      </>}
    </dialog>
    {invite && <div className="staff-portal-receipt">
      <label className="field">Client invitation link<input readOnly value={invite} onFocus={event => event.currentTarget.select()} /></label>
      <button className="button subtle" type="button" onClick={() => {
        void navigator.clipboard.writeText(invite).then(() => setNotice('Invitation link copied.'), () => setNotice('Select the invitation link to copy it.'));
      }}>Copy invitation link</button>
    </div>}
    {selected && <div className="staff-portal" key={orgId} id="staff-client-operations">
      {activeSection === 'projects' && <PortalProjects projects={projects} busy={busy} mutate={mutate}
        onCreate={role === 'admin' ? () => startCreation('project') : undefined} />}
      {activeSection === 'support' && <PortalTickets orgId={orgId} request={request} projects={projects} tickets={selected.tickets || []} members={members} busy={busy} mutate={mutate} />}
      {activeSection === 'features' && <PortalFeatures orgId={orgId} request={request} projects={projects} tickets={selected.tickets || []} features={selected.features || []} busy={busy} mutate={mutate} />}
      {activeSection === 'people' && <><PortalPeople projects={projects} members={members} busy={busy} mutate={mutate} />
        <section className="staff-portal-panel" aria-label="Staff access">
          <h2>Staff access</h2>
          {!!selected.staffGrants?.length && <ul className="staff-portal-list">{selected.staffGrants.map(grant => <li key={grant.email}>{grant.email} · {grant.role}{grant.projectName && ' · ' + grant.projectName}</li>)}</ul>}
          <PortalAdminForm busy={busy} label="Save staff access" fields={[
            { name: 'email', label: 'Staff sign-in email', type: 'email' },
            { name: 'role', label: 'Client operations role', options: [
              { value: 'delivery', label: 'Delivery lead' }, { value: 'support', label: 'Support agent' },
              { value: 'service', label: 'Service lead' }, { value: 'finance', label: 'Finance' }, { value: 'remove', label: 'Remove access' },
            ] },
            { name: 'projectId', label: 'Limit delivery access to a project', options: choices(projects), optional: true },
          ]} onSubmit={values => mutate('set_staff_access', values, 'Staff access updated.')} />
        </section></>}
      {activeSection === 'service' && <PortalService plan={selected.servicePlan} busy={busy} mutate={mutate} role={role} exportReport={month => {
        const query = month ? `?month=${encodeURIComponent(month)}` : '';
        void downloadFile(request, `portal/reports/${orgId}${query}`, `Evolve service report${month ? ` ${month}` : ''}.csv`).catch(cause => setError(errorMessage(cause)));
      }} />}
      {!!selected.notificationDelivery?.failed && <p className="staff-feedback" role="status">
        {selected.notificationDelivery.failed} portal notification deliveries need attention.
      </p>}
    </div>}
  </section>;
}
