import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { ArrowLeft, ArrowRight, BriefcaseBusiness, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, FileText, Headphones, Home as HomeIcon, Lightbulb, LoaderCircle, LogOut, Menu, Plus, Send, Share2, Settings2, Ticket as TicketIcon, Upload, UserRound, X } from 'lucide-react';
import { Brand } from '../Brand';
import { SiteLink } from '../SiteLink';
import { FeatureRequestEntry, FeatureRequestWizard, isFeatureRequestStep } from './FeatureRequest';
import { PortalAccountSettings, type AccountMutation, type AccountSettings } from './PortalAccountSettings';
import { GoogleSignIn, googleSignInMessage } from './GoogleSignIn';
import { createPortalRequestId as requestId, PortalField as Field } from './PortalForm';
import { PortalTeam, type PortalMember } from './PortalTeam';
import { OpenSoftwareRequest, PortalIdentity, SoftwareRequestsList, StartSoftwareRequest } from './SoftwareRequests';
import './portal.css';
import './portal-project.css';
import './portal-service.css';

type User = { id: string; name: string; email: string; role?: string };
type Org = { id: string; name: string; role?: string; plan?: string };
type Deliverable = { id: string; version?: number | string; summary?: string; url?: string | null; status?: string; submittedBy?: string; createdAt?: string; reviews?: Array<{ id?: string; decision?: string; comment?: string; actor?: string; createdAt?: string }> };
type Milestone = { id: string; title: string; status?: string; statusReason?: string; date?: string; targetDate?: string; dueDate?: string; summary?: string; deliverable?: string; versionId?: string; approvalVersionId?: string; deliverables?: Deliverable[] };
type TicketItem = { id: string; reference?: string; publicId?: string; internalId?: string; subject?: string; title?: string; description?: string; impact?: string; status?: string; priority?: string; projectId?: string; projectName?: string; owner?: string; ownerName?: string; assignee?: string; createdAt?: string; created_at?: string; updatedAt?: string; nextUpdate?: string; nextUpdateAt?: string; responseDueAt?: string | null; coverageResumesAt?: string | null; releaseNote?: string; resolutionSummary?: string; kind?: string; messages?: Message[]; affectedFeature?: string; affectedSystem?: string; blockedUsers?: string; classification?: 'delivery_defect' | 'warranty' | 'managed_support' | 'change_request'; mergedInto?: string | null };
type Message = { id?: string; author?: string; body?: string; text?: string; createdAt?: string; created_at?: string; internal?: boolean };
type Feature = { id: string; title?: string; summary?: string; description?: string; status?: string; projectId?: string; projectName?: string; users?: string; impact?: string; targetDate?: string | null; price?: string | number; schedule?: string; proposedCost?: string | number; proposedSchedule?: string; decisionReason?: string; approverId?: string | null; scopeRevision?: number; relatedTicketId?: string | null; changeOrderRef?: string | null; decisions?: Array<{ id?: string; decision?: string; comment?: string; actor?: string; createdAt?: string }>; messages?: Message[] };
type Project = { id: string; name?: string; title?: string; summary?: string; description?: string; status?: string; owner?: string; ownerName?: string; deliveryLead?: string; progress?: number; updatedAt?: string; updated_at?: string; lastUpdate?: { body?: string; author?: string; createdAt?: string } | null; canApprove?: boolean; milestones?: Milestone[]; nextMilestone?: Milestone; tickets?: TicketItem[]; issues?: TicketItem[]; features?: Feature[]; delivery?: { reason: string; nextAction: string; nextUpdate: string; handover: string; handoverUrl: string; warranty: string } | null };
type ServiceAvailability = { covered?: boolean; nextOpening?: string | null; dueAt?: string | null };
type ServiceCalendar = { timezone?: string; opensAt?: string; closesAt?: string; workingDays?: number[]; holidays?: string[]; responseMinutes?: Record<string, number | null> };
type MonthlyReport = { month?: string; ticketCount?: number; responseCompliance?: number | string; hoursUsed?: number; recommendations?: string[]; [key: string]: unknown };
type Plan = { id?: string; active?: boolean; name?: string; plan?: string; planName?: string; status?: string; startsAt?: string; endsAt?: string; coverage?: string; coverageStart?: string | null; coverageEnd?: string | null; coverageText?: string; timezone?: string; hoursIncluded?: number; includedHours?: number; hoursUsed?: number; hoursRemaining?: number; visitsIncluded?: number; includedVisits?: number; visitsUsed?: number; systems?: string[]; reportUrl?: string; csvUrl?: string; monthlyReport?: MonthlyReport | null; phone?: string; email?: string; backupContact?: string; availability?: ServiceAvailability; calendar?: ServiceCalendar };
export type Workspace = { organization: Org; projects: Project[]; tickets: TicketItem[]; features?: Feature[]; members?: PortalMember[]; servicePlan?: Plan | null; canUseManagedSupport?: boolean; entitlements?: { canUseManagedSupport?: boolean; managedSupport?: boolean }; referralCode?: string; referralUrl?: string; pendingActions?: Array<{ id?: string; title: string; detail?: string; href?: string }> };
type Session = { user: User; organizations: Org[] };
type Attachment = { id: string; filename: string; size?: number; createdAt?: string };
type ActionResult = { ticket?: { id?: string; status?: string }; feature?: { id?: string; status?: string }; deliverable?: { id?: string; status?: string }; message?: { id?: string }; token?: string; queued?: boolean };
type PortalAction = (name: string, fields: Record<string, unknown>) => Promise<ActionResult>;
type PortalConfig = { demoAvailable: boolean; softwareRequests: boolean; googleSignIn?: boolean };

class PortalError extends Error { status: number; fields?: Record<string, string>; constructor(message: string, status = 0, fields?: Record<string, string>) { super(message); this.status = status; this.fields = fields; } }
async function api<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try { response = await fetch(url, { credentials: 'include', ...init }); } catch { throw new PortalError('We could not reach the portal. Check your connection and try again.'); }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new PortalError(body.error || 'The request could not be completed.', response.status, body.fields);
  return body as T;
}

function loadAccountSettings(signal: AbortSignal) {
  return api<AccountSettings>('/api/portal/account', { signal });
}

function saveAccountSettings(action: AccountMutation, fields: Record<string, unknown>) {
  return api<AccountSettings>('/api/portal/account/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fields),
  });
}
const value = (v: unknown, fallback = '') => typeof v === 'string' && v ? v : fallback;
const array = <T,>(v: unknown): T[] => Array.isArray(v) ? v as T[] : [];
const projectName = (p: Project) => value(p.name || p.title, 'Untitled project');
const ticketName = (t: TicketItem) => value(t.subject || t.title, 'Support request');
const date = (v?: string) => { if (!v) return 'Date to be confirmed'; const d = new Date(v); return Number.isNaN(d.valueOf()) ? v : new Intl.DateTimeFormat('en-NG', { month: 'short', day: 'numeric', year: 'numeric' }).format(d); };
const dateTime = (value?: string | null, timeZone = 'Africa/Lagos') => value
  ? new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(new Date(value))
  : 'To be confirmed';
const ago = (v?: string) => { if (!v) return 'Recently'; const d = new Date(v); if (Number.isNaN(d.valueOf())) return v; const n = Math.max(0, Math.round((Date.now() - d.valueOf()) / 86400000)); return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : n + ' days ago'; };
const slug = (v?: string) => String(v || 'received').toLowerCase().replace(/[^a-z0-9]+/g, '-');
const progress = (p: Project) => typeof p.progress === 'number' ? Math.max(0, Math.min(100, p.progress)) : Math.round((array<Milestone>(p.milestones).filter(m => ['accepted', 'completed', 'delivered'].includes(String(m.status).toLowerCase())).length / Math.max(1, array<Milestone>(p.milestones).length)) * 100);
const fileSize = (bytes?: number) => typeof bytes !== 'number' ? '' : bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const kindLabel = (kind?: string) => String(kind || 'support').toLowerCase() === 'bug' ? 'Project bug' : 'Support request';
const managedSupportEnabled = (ws: Workspace) => ws.canUseManagedSupport ?? ws.entitlements?.canUseManagedSupport ?? ws.entitlements?.managedSupport ?? Boolean(ws.servicePlan && ws.servicePlan.active !== false && (ws.servicePlan.id || array<string>(ws.servicePlan.systems).length));

function Icon({ children }: { children: ReactNode }) { return <span className="portal-icon" aria-hidden="true">{children}</span>; }
function Badge({ children, tone }: { children: ReactNode; tone?: string }) { return <span className={'portal-badge ' + (tone || slug(String(children)))}>{children}</span>; }
function Empty({ icon, title, copy, action }: { icon: ReactNode; title: string; copy: string; action?: ReactNode }) { return <div className="portal-empty"><Icon>{icon}</Icon><h3>{title}</h3><p>{copy}</p>{action}</div>; }
function Spinner() { return <LoaderCircle className="spin" size={22} aria-label="Loading" />; }

function Login({ onLogin, onAcceptInvite, onDemo, invitePage, invite, signedIn, demoAvailable, softwareRequests, googleSignIn, googleFeedback, startProject }: {
  onLogin: (email: string, password: string) => Promise<void>;
  onAcceptInvite: (password?: string) => Promise<void>;
  onDemo: () => Promise<void>;
  invitePage: boolean;
  invite?: string;
  signedIn?: User;
  demoAvailable: boolean;
  softwareRequests: boolean;
  googleSignIn: boolean;
  googleFeedback?: string;
  startProject: boolean;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [useExisting, setUseExisting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const accepting = invitePage && (!useExisting || Boolean(signedIn));

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await task(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to open the workspace.'); }
    finally { setBusy(false); }
  }

  return (
    <div className="portal-auth" role="region" aria-label="Client workspace sign in">
      <header className="portal-auth-header"><Brand /><span className="portal-topbar-page">Client portal</span></header>
      <section className="portal-auth-layout">
        <div className="portal-auth-copy">
          <h2>Project delivery.<br />Managed support.</h2>
          <img className="portal-auth-art" src="/brand/evolve-portal-path.svg" alt="" width="384" height="208" />
        </div>
        <form className="portal-auth-card" onSubmit={event => {
          event.preventDefault();
          void run(() => accepting ? onAcceptInvite(signedIn ? undefined : password) : onLogin(email, password));
        }}>
          <h1>{accepting ? 'Accept your invitation' : 'Sign in to Evolve'}</h1>
          <p>{accepting ? (signedIn ? 'Join this workspace as ' + signedIn.email + '.' : 'Set a password to join your organisation.') : 'Open your private client workspace.'}</p>
          {invitePage && !invite && <p className="portal-alert error" role="alert">The invitation link is incomplete.</p>}
          {error && <p className="portal-alert error" role="alert">{error}</p>}
          <p><a className="text-link" href="/privacy">Privacy policy</a> · <a className="text-link" href="/terms">Terms of use</a></p>
          {!invitePage && googleFeedback && <p className="portal-alert error" role="alert">{googleFeedback}</p>}
          {!accepting && <Field label="Work email" value={email} onChange={setEmail} type="email" inputMode="email" autoComplete="username" />}
          {(!accepting || !signedIn) && <div className="portal-auth-password"><Field label="Password" value={password} onChange={setPassword} type="password" minLength={accepting ? 10 : undefined} autoComplete={accepting ? 'new-password' : 'current-password'} />
            {!invitePage && softwareRequests && <SiteLink to="/portal/recover">Forgot password?</SiteLink>}
          </div>}
          <button className="portal-button primary full" disabled={busy || (accepting && !invite)}>
            {busy ? 'Opening workspace…' : accepting ? 'Accept invitation' : 'Open workspace'}
          </button>
          {!invitePage && googleSignIn && <GoogleSignIn startProject={startProject} />}
          {invitePage && !signedIn && invite && <button className="portal-text-button portal-auth-toggle" type="button" onClick={() => {
            setUseExisting(!useExisting);
            setError('');
            setPassword('');
          }}>{useExisting ? 'Set up a new account' : 'Sign in with an existing account'}</button>}
          {!invitePage && demoAvailable && <button className="portal-text-button portal-preview-link" type="button" disabled={busy} onClick={() => void run(onDemo)}>Try the workspace preview <ArrowRight size={15} aria-hidden="true" /></button>}
          {!invitePage && softwareRequests && <SiteLink to="/portal/start" className="portal-login-project" aria-label="Start a software project">
            <img src="/brand/portal-actions/software-project.svg" alt="" width="72" height="48" />
            <span><strong>Start a software project</strong><small>Send your brief to Evolve</small></span>
            <ArrowRight size={18} aria-hidden="true" />
          </SiteLink>}
        </form>
      </section>
    </div>
  );
}

function WorkspaceMenu({ workspace, softwareEnabled, canStart, projectId, path, navigate }: {
  workspace?: Workspace; softwareEnabled: boolean; canStart: boolean; projectId?: string;
  path: string; navigate: (route: string) => void;
}) {
  function shortcut(label: string, route: string, Glyph: typeof Plus) {
    return <button type="button" onClick={() => navigate(route)} aria-current={path === route ? 'page' : undefined}>
      <Glyph size={18} aria-hidden="true" /><span>{label}</span><ChevronRight size={15} aria-hidden="true" />
    </button>;
  }

  const hasProjects = Boolean(workspace?.projects.length);
  const targetProject = projectId || (workspace?.projects.length === 1 ? workspace.projects[0].id : '');
  const projectQuery = targetProject ? '?project=' + encodeURIComponent(targetProject) : '';
  return <nav className="portal-drawer-tasks" aria-label="Workspace shortcuts">
    {((softwareEnabled && (canStart || workspace)) || hasProjects) && <section>
      <h2>Project requests</h2>
      {softwareEnabled && canStart && shortcut('Start a software project', '/portal/start', Plus)}
      {softwareEnabled && workspace && shortcut('Track software requests', '/portal/requests', FileText)}
      {hasProjects && shortcut('Feature requests', '/portal/features/new' + projectQuery, Lightbulb)}
    </section>}
    {workspace && <section>
      <h2>Workspace tools</h2>
      {managedSupportEnabled(workspace) && shortcut('Contact support', '/portal/support/new', Headphones)}
      {hasProjects && shortcut('Report a project bug', '/portal/support/new?kind=bug' + (targetProject ? '&project=' + encodeURIComponent(targetProject) : ''), TicketIcon)}
      {shortcut('Workspace & plan', '/portal/account/plan', Settings2)}
      {shortcut('Recommend Evolve', '/portal/recommend', Share2)}
    </section>}
  </nav>;
}

function Sidebar({ active, navigate, logout, user, workspace, mobile, setMobile, shortcuts }: {
  active: string; navigate: (route: string) => void; logout: () => void; user: User;
  workspace?: Org; shortcuts: ReactNode; mobile: boolean; setMobile: (open: boolean) => void;
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (mobile && !drawer.current?.open) drawer.current?.showModal();
    if (!mobile && drawer.current?.open) drawer.current.close();
    if (!mobile) return;
    const desktop = matchMedia('(min-width: 980px)');
    const onResize = (event: MediaQueryListEvent) => { if (event.matches) setMobile(false); };
    desktop.addEventListener('change', onResize);
    return () => desktop.removeEventListener('change', onResize);
  }, [mobile]);
  const nav = workspace ? [
    { id: 'home', label: 'Overview', icon: HomeIcon, route: '/portal' },
    { id: 'projects', label: 'Projects', icon: BriefcaseBusiness, route: '/portal/projects' },
    { id: 'support', label: 'Support', icon: Headphones, route: '/portal/support' },
    { id: 'features', label: 'Feature requests', icon: Lightbulb, route: '/portal/features' },
  ] : [{ id: 'projects', label: 'Project requests', icon: BriefcaseBusiness, route: '/portal/requests' }];

  function content(inDrawer: boolean) {
    return <div className="portal-sidebar-inner">
      {inDrawer && <div className="portal-sidebar-top"><Brand surface="dark" />
        <button className="portal-icon-button portal-mobile-close" onClick={() => setMobile(false)} aria-label="Close menu" autoFocus><X size={19} aria-hidden="true" /></button>
      </div>}
      {workspace && <p className="portal-sidebar-workspace">{workspace.name}</p>}
      {inDrawer ? shortcuts : <nav className="portal-nav" aria-label="Workspace navigation">
        {nav.map(item => <button key={item.id} className={active === item.id ? 'active' : ''} aria-current={active === item.id ? 'page' : undefined} onClick={() => navigate(item.route)}>
          <item.icon size={18} aria-hidden="true" /><span>{item.label}</span>
        </button>)}
      </nav>}
      <div className="portal-sidebar-spacer" />
      {!inDrawer && <button className={'portal-sidebar-link ' + (active === 'account' ? 'active' : '')} onClick={() => navigate('/portal/account')}><Settings2 size={18} aria-hidden="true" /> <span>Account & plan</span></button>}
      <div className="portal-user-chip">
        <div className="portal-avatar" aria-hidden="true">{value(user.name, 'C').slice(0, 1).toUpperCase()}</div>
        <div><strong>{value(user.name, 'Client')}</strong><small>{value(user.email)}</small></div>
        <button className="portal-icon-button" onClick={logout} aria-label="Sign out"><LogOut size={17} aria-hidden="true" /></button>
      </div>
    </div>;
  }
  return <>
    <aside className="portal-sidebar">{content(false)}</aside>
    <dialog ref={drawer} className="portal-mobile-drawer" aria-label="Workspace menu" onClose={() => setMobile(false)} onCancel={() => setMobile(false)}>
      <button className="portal-drawer-scrim" type="button" tabIndex={-1} aria-hidden="true" onClick={() => setMobile(false)} />
      {content(true)}
    </dialog>
  </>;
}
function Topbar({ title, pageHeading, menu, navigate, user }: {
  title: string;
  pageHeading: boolean;
  menu: () => void;
  navigate: (route: string) => void;
  user: User;
}) {
  const Title = pageHeading ? 'h1' : 'span';
  return <header className="portal-topbar">
    <button className="portal-icon-button portal-menu-button" type="button" onClick={menu} aria-label="Open menu" aria-haspopup="dialog">
      <Menu size={21} aria-hidden="true" />
    </button>
    <div className="portal-topbar-title">
      <Brand />
      <Title className="portal-topbar-page">{title}</Title>
    </div>
    <button className="portal-avatar portal-avatar-small" type="button" onClick={() => navigate('/portal/account')} aria-label="Open account">
      {value(user.name, 'C').slice(0, 1).toUpperCase()}
    </button>
  </header>;
}
function Heading({ title, copy, action }: { kicker: string; title: string; copy: string; action?: ReactNode }) { return <div className="portal-page-heading"><div><h1>{title}</h1>{copy && <p>{copy}</p>}</div>{action}</div>; }

function ProjectCard({ project, open }: { project: Project; open: () => void }) {
  const milestones = array<Milestone>(project.milestones);
  const pct = progress(project);
  return <button className="portal-project-card" type="button" onClick={open}>
    <span className="portal-card-top"><Badge>{value(project.status, 'In progress')}</Badge><ArrowRight size={17} aria-hidden="true" /></span>
    <strong className="portal-project-title">{projectName(project)}</strong>
    {project.summary && <span className="portal-project-summary">{project.summary}</span>}
    {project.lastUpdate?.createdAt && <span className="portal-project-update-preview">Updated {date(project.lastUpdate.createdAt)}</span>}
    {project.lastUpdate?.body && <span className="portal-project-summary">{project.lastUpdate.body}</span>}
    {milestones.length > 0 && <span className="portal-progress-meta"><span>{pct}% complete</span><span>{milestones.filter(milestone => milestone.status === 'Accepted').length} of {milestones.length} milestones</span></span>}
    {milestones.length > 0 && <span className="portal-progress-track" aria-hidden="true"><span style={{ width: pct + '%' }} /></span>}
  </button>;
}
function TicketRow({ ticket, open }: { ticket: TicketItem; open: () => void }) {
  return <button className="portal-list-row portal-plain-row ticket-row" type="button" onClick={open}>
    <span><strong>{ticketName(ticket)}</strong><small>{ticket.reference || ticket.publicId || ticket.id}</small></span>
    <Badge>{value(ticket.status, 'Received')}</Badge>
    <ArrowRight size={16} aria-hidden="true" />
  </button>;
}

function Attachments({ orgId, entity, parentId }: { orgId: string; entity: 'ticket' | 'feature'; parentId: string }) {
  const [files, setFiles] = useState<Attachment[]>([]); const [loading, setLoading] = useState(true); const [uploading, setUploading] = useState(false); const [error, setError] = useState('');
  const endpoint = `/api/portal/files/${encodeURIComponent(orgId)}/${entity}/${encodeURIComponent(parentId)}`;
  const load = useCallback(async () => { setLoading(true); try { const result = await api<{ files?: Attachment[] }>(endpoint); setFiles(array<Attachment>(result.files)); setError(''); } catch (err) { setError(err instanceof Error ? err.message : 'Attachments are unavailable.'); } finally { setLoading(false); } }, [endpoint]);
  useEffect(() => { void load(); }, [load]);
  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) { setError('Choose a PNG, JPEG, or WebP image under 2 MB.'); return; }
    setUploading(true); setError('');
    try {
      const response = await fetch(`${endpoint}?filename=${encodeURIComponent(file.name)}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': file.type }, body: file });
      const body = await response.json().catch(() => ({})); if (!response.ok) throw new PortalError(body.error || 'The attachment could not be uploaded.', response.status);
      await load();
    } catch (err) { setError(err instanceof Error ? err.message : 'The attachment could not be uploaded.'); } finally { setUploading(false); }
  };
  return <section className="portal-attachments" aria-labelledby={`${entity}-attachments-${parentId}`}><div className="portal-attachments-header"><div><span className="portal-label" id={`${entity}-attachments-${parentId}`}>Attachments</span><p>Share a screenshot when it helps explain the request.</p></div><label className="portal-button secondary small portal-upload-button"><Upload size={15} />{uploading ? 'Uploading…' : 'Add screenshot'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} disabled={uploading} aria-label={`Add screenshot to ${entity}`} /></label></div>{error && <div className="portal-alert error" role="alert">{error}</div>}{loading ? <div className="portal-attachment-loading"><Spinner /> Loading attachments…</div> : files.length ? <ul className="portal-attachment-list">{files.map(file => { const href = `${endpoint}/${encodeURIComponent(file.id)}`; return <li key={file.id}><a href={href} target="_blank" rel="noreferrer"><img src={href} alt={file.filename} loading="lazy" /><span><strong>{file.filename}</strong><small>{fileSize(file.size)}{file.createdAt ? ` · ${date(file.createdAt)}` : ''}</small></span><ArrowRight size={15} /></a></li>; })}</ul> : <p className="portal-attachment-empty">No screenshots attached yet.</p>}</section>;
}

function QuickActionCard({ label, artwork, open }: { label: string; artwork: string; open: () => void }) {
  return <button className="portal-action-card" type="button" onClick={open}>
    <span className="portal-action-card-art">
      <img src={artwork} alt="" width="120" height="64" />
    </span>
    <span className="portal-action-card-label">
      <strong>{label}</strong>
      <ArrowRight size={16} aria-hidden="true" />
    </span>
  </button>;
}

function Home({ ws, canStartProject, navigate }: { ws: Workspace; canStartProject: boolean; navigate: (r: string) => void }) {
  const projects = array<Project>(ws.projects).filter(project => !['closed', 'archived', 'completed'].includes(String(project.status).toLowerCase()));
  const tickets = array<TicketItem>(ws.tickets).slice().sort((left, right) =>
    Date.parse(right.updatedAt || right.createdAt || '') - Date.parse(left.updatedAt || left.createdAt || ''));
  const next = projects.flatMap(project => array<Milestone>(project.milestones)
    .filter(milestone => !['accepted', 'completed', 'delivered'].includes(String(milestone.status).toLowerCase()))
    .map(milestone => ({ project, milestone, target: milestone.dueDate || milestone.targetDate || milestone.date })))
    .sort((left, right) => (left.target || '9999').localeCompare(right.target || '9999'))[0];
  const supportEnabled = managedSupportEnabled(ws);
  const actions = [
    ...projects.filter(project => project.canApprove).flatMap(project => array<Milestone>(project.milestones)
      .filter(milestone => String(milestone.status).toLowerCase() === 'awaiting client review')
      .map(milestone => ({ id: milestone.id, title: milestone.title, detail: 'Review milestone · ' + projectName(project), href: '/portal/projects/' + project.id }))),
    ...array<Feature>(ws.features).filter(feature => feature.status === 'Awaiting approval' && projects.some(project => project.id === feature.projectId && project.canApprove))
      .map(feature => ({ id: feature.id, title: 'Review ' + feature.title, detail: 'Feature scope', href: '/portal/features/' + feature.id })),
    ...tickets.filter(ticket => ticket.internalId && ['Waiting for you', 'Ready to verify'].includes(ticket.status || ''))
      .map(ticket => ({ id: ticket.id, title: ticketName(ticket), detail: ticket.status || '', href: '/portal/tickets/' + ticket.id })),
  ];

  return (
    <div className="portal-view portal-home">
      {next ? <button className="portal-next-card" type="button" onClick={() => navigate('/portal/projects/' + next.project.id)}>
        <span>
          <span className="portal-next-label">Next milestone</span>
          <strong>{next.milestone.title}</strong>
          <span className="portal-next-meta">{projectName(next.project)}{next.target ? ' · Due ' + date(next.target) : ''}</span>
          {next.milestone.statusReason && <span className="portal-next-update">{next.milestone.statusReason}</span>}
        </span>
        <ArrowRight className="portal-next-arrow" size={20} aria-hidden="true" />
      </button> : projects.length > 0 && <div className="portal-next-card">
        <span><span className="portal-next-label">Milestones</span><strong>No upcoming dates</strong></span>
      </div>}
      {actions.length > 0 && <section className="portal-section portal-attention">
        <div className="portal-section-heading"><h2>Needs your attention</h2></div>
        <div className="portal-list-card">{actions.map(item => <button className="portal-list-row portal-plain-row" key={item.id} type="button" onClick={() => navigate(item.href)}>
          <span><strong>{item.title}</strong><small>{item.detail}</small></span><ArrowRight size={16} aria-hidden="true" />
        </button>)}</div>
      </section>}
      <section className="portal-section portal-home-actions">
        <div className="portal-section-heading"><h2>Quick actions</h2></div>
        <div className="portal-action-grid">
          {canStartProject && <QuickActionCard label="Start a software project" artwork="/brand/portal-actions/software-project.svg"
            open={() => navigate('/portal/start')} />}
          {supportEnabled && <QuickActionCard label="Get support" artwork="/brand/portal-actions/support.svg"
            open={() => navigate('/portal/support/new')} />}
          {projects.length > 0 && <QuickActionCard label="Report a project bug" artwork="/brand/portal-actions/project-bug.svg"
            open={() => navigate('/portal/support/new?kind=bug' + (projects.length === 1 ? '&project=' + projects[0].id : ''))} />}
          {projects.length > 0 && <QuickActionCard label="Request a feature" artwork="/brand/portal-actions/feature.svg"
            open={() => navigate('/portal/features/new' + (projects.length === 1 ? '?project=' + projects[0].id : ''))} />}
          {supportEnabled && <QuickActionCard label="View service plan" artwork="/brand/portal-actions/service-plan.svg"
            open={() => navigate('/portal/account/plan')} />}
          <QuickActionCard label="Recommend Evolve" artwork="/brand/portal-actions/recommend.svg"
            open={() => navigate('/portal/recommend')} />
        </div>
      </section>
      <div className="portal-home-columns">
        {!!projects.length && <section className="portal-section">
          <div className="portal-section-heading"><h2>Active projects</h2>{projects.length > 2 && <button className="portal-text-button" onClick={() => navigate('/portal/projects')}>View all</button>}</div>
          <div className="portal-project-grid">{projects.slice(0, 2).map(project => <ProjectCard project={project} open={() => navigate('/portal/projects/' + project.id)} key={project.id} />)}</div>
        </section>}
        {(tickets.length > 0 || supportEnabled) && <section className="portal-section">
          <div className="portal-section-heading"><h2>Recent issues</h2>{tickets.length > 3 && <button className="portal-text-button" onClick={() => navigate('/portal/support')}>View all</button>}</div>
          {tickets.length ? <div className="portal-list-card portal-ticket-list">{tickets.slice(0, 3).map(ticket => <TicketRow ticket={ticket} open={() => navigate('/portal/tickets/' + ticket.id)} key={ticket.id} />)}</div> : <p className="portal-home-empty">No open issues yet.</p>}
        </section>}
      </div>
    </div>
  );
}

function Projects({ ws, navigate, softwareRequests, canStart }: {
  ws: Workspace; navigate: (route: string) => void; softwareRequests: boolean; canStart: boolean;
}) {
  const projects = array<Project>(ws.projects);
  return <div className="portal-view">
    <Heading kicker="" title="Projects" copy="" action={softwareRequests && canStart
      ? <button className="portal-button primary" onClick={() => navigate('/portal/start')}><Plus size={17} aria-hidden="true" /> Start a software project</button>
      : <button className="portal-button primary" onClick={() => navigate('/portal/features/new')}><Lightbulb size={17} aria-hidden="true" /> Request a feature</button>} />
    {softwareRequests && <SoftwareRequestsList api={api} navigate={navigate} orgId={ws.organization.id} />}
    <section className="portal-section" aria-labelledby="active-projects-heading">
      <div className="portal-section-heading"><h2 id="active-projects-heading">Active and completed projects</h2></div>
      {projects.length ? <div className="portal-project-grid portal-project-grid-wide">
        {projects.map(project => <ProjectCard project={project} open={() => navigate('/portal/projects/' + project.id)} key={project.id} />)}
      </div> : <Empty icon={<BriefcaseBusiness size={21} />} title="No projects yet" copy="Projects appear here once Evolve confirms kickoff." />}
    </section>
  </div>;
}

function describeMilestone(item: Milestone) {
  const rawStatus = value(item.status, 'Planned');
  const complete = ['accepted', 'completed', 'delivered'].includes(rawStatus.toLowerCase());
  const deliverables = array<Deliverable>(item.deliverables).slice().sort((left, right) =>
    (Date.parse(right.createdAt || '') || 0) - (Date.parse(left.createdAt || '') || 0)
    || String(right.version || '').localeCompare(String(left.version || ''), undefined, { numeric: true }));
  const latest = deliverables[0];
  const awaiting = ['awaiting client review', 'awaiting_review'];
  const ready = Boolean(latest?.id && awaiting.includes(String(latest.status || '').toLowerCase()));
  const status = complete ? 'Completed' : ready ? 'Ready to review' : awaiting.includes(rawStatus.toLowerCase()) ? 'Review pending' : rawStatus;
  return { item, complete, deliverables, latest, ready, status, due: item.dueDate || item.targetDate || item.date };
}

type ProjectMilestone = ReturnType<typeof describeMilestone>;

function DeliverableReview({ deliverableId, action }: { deliverableId: string; action: PortalAction }) {
  const [editing, setEditing] = useState(false);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function decide(decision: 'approve_deliverable' | 'request_deliverable_changes') {
    setSaving(true);
    setError('');
    try {
      await action(decision, { deliverableId, comment: decision === 'request_deliverable_changes' ? comment.trim() : '' });
      setComment('');
      setEditing(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The review could not be saved.');
    } finally { setSaving(false); }
  }

  return <div className="portal-project-review">
    {editing ? <form onSubmit={event => { event.preventDefault(); if (comment.trim()) void decide('request_deliverable_changes'); }}>
      <Field label="What should change?" value={comment} onChange={setComment} area />
      <div className="portal-project-review-buttons">
        <button className="portal-button primary" disabled={saving || !comment.trim()}>Send change request</button>
        <button className="portal-button secondary" type="button" disabled={saving} onClick={() => { setEditing(false); setError(''); }}>Cancel</button>
      </div>
    </form> : <div className="portal-project-review-buttons">
      <button className="portal-button primary" type="button" disabled={saving} onClick={() => void decide('approve_deliverable')}>Accept deliverable</button>
      <button className="portal-button secondary" type="button" disabled={saving} onClick={() => { setEditing(true); setError(''); }}>Request changes</button>
    </div>}
    {error && <p className="portal-alert error" role="alert">{error}</p>}
  </div>;
}

function MilestoneDetails({ stage, canReview, action, showHistory = true }: {
  stage: ProjectMilestone; canReview: boolean; action: PortalAction; showHistory?: boolean;
}) {
  const { item, latest, ready, deliverables } = stage;
  return <div className="portal-project-milestone-details">
    {item.summary && <p>{item.summary}</p>}
    {item.statusReason && <p>{item.statusReason}</p>}
    {latest ? <>
      {showHistory && latest.version && <small>Version {latest.version}</small>}
      {latest.summary && <p>{latest.summary}</p>}
      {latest.url && <a href={latest.url} target="_blank" rel="noreferrer">Open deliverable</a>}
    </> : item.deliverable && <p>{item.deliverable}</p>}
    {ready && canReview && latest?.id &&
      <DeliverableReview key={latest.id} deliverableId={latest.id} action={action} />}
    {showHistory && deliverables.some(deliverable => deliverable.reviews?.length) && <div className="portal-project-review-history">
      <h3>Review history</h3>
      <ul>
        {deliverables.flatMap(deliverable => (deliverable.reviews || []).map(review => <li key={review.id}>
          {deliverable.version} · {review.decision === 'accepted' ? 'Accepted' : 'Changes requested'} · {review.actor} · {date(review.createdAt)}{review.comment ? ' · ' + review.comment : ''}
        </li>))}
      </ul>
    </div>}
  </div>;
}

function MilestoneRow({ stage, canReview, action }: { stage: ProjectMilestone; canReview: boolean; action: PortalAction }) {
  const { item, latest, due, status } = stage;
  const label = <span className="portal-project-stage-label">
    <strong>{item.title}</strong>
    <small>{status}{due && ' · Due ' + date(due)}</small>
  </span>;
  if (!item.summary && !item.statusReason && !latest && !item.deliverable) {
    return <div className="portal-project-stage">{label}</div>;
  }
  return <details className="portal-project-stage">
    <summary>{label}<ChevronDown size={16} aria-hidden="true" /></summary>
    <MilestoneDetails stage={stage} canReview={canReview} action={action} />
  </details>;
}

function ProjectSection({ label, count, children }: { label: string; count?: number; children: ReactNode }) {
  return <details className="portal-project-section">
    <summary><span>{label}</span>{Boolean(count) && <small>{count}</small>}<ChevronDown size={17} aria-hidden="true" /></summary>
    <div className="portal-project-section-content">{children}</div>
  </details>;
}

function Project({ project, ws, navigate, action }: { project: Project; ws: Workspace; navigate: (r: string) => void; action: PortalAction }) {
  const milestones = array<Milestone>(project.milestones).map(describeMilestone);
  const tickets = project.issues ?? project.tickets ?? array<TicketItem>(ws.tickets).filter(ticket => ticket.projectId === project.id);
  const features = project.features ?? array<Feature>(ws.features).filter(feature => feature.projectId === project.id);
  const completed = milestones.filter(stage => stage.complete).length;
  const canApprove = Boolean(project.canApprove);
  const review = canApprove ? milestones.find(stage => stage.ready) : undefined;
  const focus = review || milestones.find(stage => !stage.complete);
  const lead = value(project.deliveryLead || project.ownerName || project.owner);
  const update = project.lastUpdate;
  const delivery = project.delivery;
  const paused = project.status === 'Paused';
  const finished = project.status === 'Completed';
  const showHandover = Boolean(delivery?.handover && ['Launched', 'Completed'].includes(project.status || ''));

  return <div className="portal-view portal-project-view">
    <button className="portal-back" type="button" onClick={() => navigate('/portal/projects')}><ArrowLeft size={16} aria-hidden="true" /> Projects</button>
    <div className="portal-project-intro">
      <h1>{projectName(project)}</h1>
      {project.summary && <p>{project.summary}</p>}
    </div>
    {milestones.length > 0 && <div className="portal-project-progress">
      <p aria-live="polite">{completed} of {milestones.length} milestones complete</p>
      <progress value={completed} max={milestones.length} aria-label="Project milestone progress" />
    </div>}

    {paused && <section className="portal-software-panel portal-project-delivery">
      <h2>Project paused</h2>
      {delivery?.reason && <p>{delivery.reason}</p>}
      {delivery?.nextAction && <p><strong>Next step</strong> {delivery.nextAction}</p>}
    </section>}
    {focus && (review || (!paused && !finished)) && <section className="portal-project-focus" aria-labelledby="portal-project-focus-title">
      <p className="portal-project-focus-label">{review ? 'Ready for your review' : 'Next up'}</p>
      <h2 id="portal-project-focus-title">{focus.item.title}</h2>
      <div className="portal-project-focus-meta">
        {!review && <span>{focus.ready ? 'Waiting for the project approver' : focus.status}</span>}
        {focus.due && <time dateTime={focus.due}>Due {date(focus.due)}</time>}
      </div>
      {review ? <MilestoneDetails stage={review} canReview action={action} showHistory={false} />
        : focus.item.statusReason && <p className="portal-project-focus-note">{focus.item.statusReason}</p>}
    </section>}

    {update?.body ? <section className="portal-project-latest" aria-labelledby="portal-project-latest-heading">
      <div>
        <h2 id="portal-project-latest-heading">Latest update</h2>
        {update.createdAt && <time dateTime={update.createdAt}>{date(update.createdAt)}</time>}
      </div>
      <p>{update.body}</p>
      {(lead || update.author) && <small>{lead ? 'Delivery lead · ' + lead : update.author}</small>}
    </section> : lead && <p className="portal-project-lead">Delivery lead · {lead}</p>}
    {delivery?.nextUpdate && !finished && <p className="portal-project-lead">Next update expected <time dateTime={delivery.nextUpdate}>{date(delivery.nextUpdate)}</time></p>}

    {showHandover && <section className="portal-software-panel portal-project-delivery" aria-labelledby="portal-project-handover">
      <h2 id="portal-project-handover">Launch and handover</h2>
      <p>{delivery?.handover}</p>
      {delivery?.handoverUrl && <a className="portal-button secondary" href={delivery.handoverUrl} target="_blank" rel="noreferrer">Open handover documentation <ArrowRight size={16} aria-hidden="true" /></a>}
      {delivery?.warranty && <><h3>Warranty and support</h3><p>{delivery.warranty}</p></>}
      <button className="portal-text-button" type="button" onClick={() => navigate('/portal/support/new?kind=bug&project=' + project.id)}>Report a project issue <ArrowRight size={16} aria-hidden="true" /></button>
    </section>}

    <div className="portal-project-sections">
      <ProjectSection label="All milestones">
        {milestones.length > 0 ? <div className="portal-project-stage-list">
          {milestones.map(stage => <MilestoneRow key={stage.item.id} stage={stage}
            canReview={canApprove && stage.item.id !== review?.item.id} action={action} />)}
        </div> : <p className="portal-project-empty-note">No milestones have been added yet.</p>}
      </ProjectSection>
      <ProjectSection label="Reported issues" count={tickets.length}>
        {tickets.length ? <div className="portal-list-card">{tickets.map(ticket => <TicketRow key={ticket.id} ticket={ticket} open={() => navigate('/portal/tickets/' + ticket.id)} />)}</div>
          : <p className="portal-project-empty-note">No issues have been reported.</p>}
        <button className="portal-button secondary" type="button" onClick={() => navigate('/portal/support/new?project=' + project.id)}>Report an issue</button>
      </ProjectSection>
      <ProjectSection label="Feature requests" count={features.length}>
        {features.length ? <div className="portal-list-card">{features.map(feature => <FeatureRow key={feature.id} item={feature} open={() => navigate('/portal/features/' + feature.id)} />)}</div>
          : <p className="portal-project-empty-note">No feature requests yet.</p>}
        <button className="portal-button secondary" type="button" onClick={() => navigate('/portal/features/new?project=' + project.id)}>Request a feature</button>
      </ProjectSection>
    </div>
  </div>;
}
function FeatureRow({ item, open }: { item: Feature; open: () => void }) {
  return <button className="portal-list-row portal-plain-row" type="button" onClick={open}>
    <span><strong>{value(item.title, 'Feature request')}</strong><small>{value(item.projectName, 'Project request')}</small></span>
    <Badge>{value(item.status, 'Submitted')}</Badge><ArrowRight size={16} aria-hidden="true" />
  </button>;
}

function supportHours(plan: Plan) {
  const calendar = plan.calendar;
  if (plan.coverageText || plan.coverage) return plan.coverageText || plan.coverage;
  if (!calendar?.opensAt || !calendar.closesAt) return '';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return [
    calendar.workingDays?.map(day => days[day]).filter(Boolean).join(', '),
    calendar.opensAt + '–' + calendar.closesAt,
    calendar.timezone || plan.timezone,
  ].filter(Boolean).join(' · ');
}

function CoverageStatus({ plan }: { plan: Plan }) {
  const availability = plan.availability;
  if (!availability) return null;
  const text = availability.covered ? 'Staffed now' : availability.nextOpening
    ? 'Reopens ' + dateTime(availability.nextOpening, plan.timezone) : 'Outside staffed hours';
  return <span className="portal-coverage-status" data-staffed={Boolean(availability.covered)}>{text}</span>;
}

const requestFilters = ['All', 'Open', 'Closed'] as const;

function Support({ ws, navigate }: { ws: Workspace; navigate: (route: string) => void }) {
  const [filter, setFilter] = useState<(typeof requestFilters)[number]>('All');
  const tickets = array<TicketItem>(ws.tickets).slice().sort((left, right) =>
    Date.parse(right.updatedAt || right.createdAt || '') - Date.parse(left.updatedAt || left.createdAt || ''));
  const plan = ws.servicePlan;
  const supportEnabled = managedSupportEnabled(ws);
  const canRequest = supportEnabled || ws.projects.length > 0;
  const newRequest = supportEnabled ? '/portal/support/new' : '/portal/support/new?kind=bug';
  const hours = supportEnabled && plan ? supportHours(plan) : '';
  const visibleTickets = filter === 'All' ? tickets : tickets.filter(ticket =>
    (ticket.status === 'Closed') === (filter === 'Closed'));

  return <div className="portal-view portal-support-view">
    {canRequest && <section className="portal-support-hero" aria-labelledby="portal-support-service">
      <div className="portal-support-hero-main">
        <div>
          {supportEnabled && plan && <CoverageStatus plan={plan} />}
          <h2 id="portal-support-service">{supportEnabled ? 'Managed support' : 'Project support'}</h2>
          {hours && <p>{hours}</p>}
        </div>
        <img src={supportEnabled ? '/brand/portal-actions/support.svg' : '/brand/portal-actions/project-bug.svg'} alt="" width="120" height="64" />
        <button className="portal-button portal-support-cta" type="button" onClick={() => navigate(newRequest)}>
          {supportEnabled ? 'Get support' : 'Report a project bug'} <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
      {supportEnabled && plan && (plan.phone || plan.email || (plan.availability?.covered && plan.backupContact)) &&
        <div className="portal-support-contacts">
          {plan.phone && <a href={'tel:' + plan.phone}>Call {plan.phone}</a>}
          {plan.email && <a href={'mailto:' + plan.email}>Email support</a>}
          {plan.availability?.covered && plan.backupContact && <p>Critical escalation · {plan.backupContact}</p>}
        </div>}
    </section>}
    <section className="portal-support-requests" aria-labelledby="portal-request-list-heading">
      <div className="portal-support-list-header">
        <h2 id="portal-request-list-heading">Requests</h2>
        {tickets.length > 0 && <div className="portal-request-filters" role="group" aria-label="Filter requests">
          {requestFilters.map(option => <button key={option} type="button" aria-pressed={filter === option}
            onClick={() => setFilter(option)}>{option}</button>)}
        </div>}
      </div>
      {visibleTickets.length ? <div className="portal-list-card portal-ticket-list">
        {visibleTickets.map(ticket => <TicketRow ticket={ticket} open={() => navigate('/portal/tickets/' + ticket.id)} key={ticket.id} />)}
      </div> : <p className="portal-service-panel portal-request-empty">
        {filter === 'All' ? 'No requests yet.' : 'No ' + filter.toLowerCase() + ' requests.'}
      </p>}
    </section>
  </div>;
}
function Ticket({ ticket, orgId, timezone, action, navigate }: { ticket: TicketItem; orgId: string; timezone?: string; action: PortalAction; navigate: (r: string) => void }) {
  const [reply, setReply] = useState('');
  const [verifyReason, setVerifyReason] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const replyKey = useRef('');
  const messages = array<Message>(ticket.messages).filter(message => !message.internal);
  const canReadThread = Boolean(ticket.internalId);
  const closed = ticket.status === 'Closed';
  const needsVerification = ticket.status === 'Ready to verify';
  const classification = ticket.classification && {
    delivery_defect: 'Delivery defect', warranty: 'Warranty issue', managed_support: 'Managed support', change_request: 'Change request',
  }[ticket.classification];

  async function send(name: string, message: string, clear: (value: string) => void, key?: string) {
    setBusy(true);
    setError('');
    try {
      await action(name, { ticketId: ticket.id, message: message.trim(), requestId: key });
      clear('');
      if (key) replyKey.current = '';
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The request could not be updated.');
    } finally { setBusy(false); }
  }
  return <div className="portal-view">
    <button className="portal-back" onClick={() => navigate('/portal/support')}><ArrowLeft size={16} aria-hidden="true" /> Support</button>
    <div className="portal-ticket-heading"><div>
      <span className="portal-kicker">{ticket.reference || ticket.publicId || ticket.id}</span>
      <h1>{ticketName(ticket)}</h1>
      <div className="portal-inline-meta"><Badge>{value(ticket.status, 'Received')}</Badge><span>{kindLabel(ticket.kind)}</span></div>
    </div></div>
    <div className="portal-ticket-layout">
      <section className="portal-thread" aria-label={canReadThread ? 'Ticket conversation' : 'Published issue'}>
        <div className="portal-thread-intro"><div>
          <p>{ticket.description || 'Published project issue'}</p>
          {ticket.affectedFeature && <small>Affected feature · {ticket.affectedFeature}</small>}
          {ticket.affectedSystem && <small>Affected system · {ticket.affectedSystem}</small>}
          {ticket.impact && <small>Business impact · {ticket.impact}</small>}
          {ticket.blockedUsers && <small>Who is blocked · {ticket.blockedUsers}</small>}
        </div></div>
        {error && <div className="portal-alert error" role="alert">{error}</div>}
        {canReadThread && messages.length > 0 && <div className="portal-message-list">
          {messages.map((message, index) => <article className="portal-message" key={message.id || index}><div>
            <div className="portal-message-meta"><strong>{value(message.author, 'Evolve support')}</strong><time>{ago(message.createdAt || message.created_at)}</time></div>
            <p>{value(message.body || message.text)}</p>
          </div></article>)}
        </div>}
        {ticket.resolutionSummary && <div className="portal-detail-callout"><span className="portal-label">Resolution</span><strong>{ticket.resolutionSummary}</strong></div>}
        {ticket.releaseNote && <div className="portal-detail-callout"><span className="portal-label">Release note</span><strong>{ticket.releaseNote}</strong></div>}
        {canReadThread && !closed && <form className="portal-reply-box" onSubmit={event => {
          event.preventDefault();
          if (!reply.trim()) return;
          replyKey.current ||= requestId();
          void send('reply_ticket', reply, setReply, replyKey.current);
        }}>
          <label className="portal-field"><span>Reply to support</span><textarea value={reply} onChange={event => setReply(event.target.value)} rows={3} /></label>
          <button className="portal-button primary small" disabled={busy || !reply.trim()}>Send reply</button>
        </form>}
        {canReadThread && <Attachments orgId={orgId} entity="ticket" parentId={ticket.id} />}
      </section>
      <aside className="portal-ticket-aside">
        <div><span className="portal-label">Owner</span><strong>{value(ticket.ownerName || ticket.owner || ticket.assignee, 'Evolve support')}</strong></div>
        <div><span className="portal-label">Next update</span><strong>{ticket.nextUpdateAt || ticket.nextUpdate ? dateTime(ticket.nextUpdateAt || ticket.nextUpdate, timezone) : 'After triage'}</strong></div>
        {classification && <div><span className="portal-label">Scope</span><strong>{classification}</strong></div>}
        {ticket.priority === 'critical' && <div><span className="portal-label">Priority</span><strong>Critical</strong></div>}
        {ticket.responseDueAt && <div><span className="portal-label">First response due</span><strong>{dateTime(ticket.responseDueAt, timezone)}</strong></div>}
        {ticket.coverageResumesAt && <div><span className="portal-label">Coverage resumes</span><strong>{dateTime(ticket.coverageResumesAt, timezone)}</strong></div>}
        {canReadThread && needsVerification && <div className="portal-action-panel">
          <label className="portal-field"><span>Verification note <small>Optional</small></span><textarea value={verifyReason} onChange={event => setVerifyReason(event.target.value)} rows={3} /></label>
          <button className="portal-button primary full" onClick={() => void send('verify_ticket', verifyReason, setVerifyReason)} disabled={busy}>Confirm fix</button>
        </div>}
        {canReadThread && (closed || needsVerification) && !ticket.mergedInto && <div className="portal-action-panel">
          <label className="portal-field"><span>Why reopen this request?</span><textarea value={reopenReason} onChange={event => setReopenReason(event.target.value)} rows={3} required /></label>
          <button className="portal-button secondary full" onClick={() => void send('reopen_ticket', reopenReason, setReopenReason)} disabled={busy || !reopenReason.trim()}>Reopen request</button>
        </div>}
      </aside>
    </div>
  </div>;
}

function SupportRequestForm({ projectId, bug, projects, systemOptions, canUseManagedSupport, navigate, action }: {
  projectId?: string; bug?: boolean; projects: Project[]; systemOptions: string[]; canUseManagedSupport: boolean;
  navigate: (route: string) => void; action: PortalAction;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [impact, setImpact] = useState('');
  const [area, setArea] = useState('');
  const [steps, setSteps] = useState('');
  const [device, setDevice] = useState('');
  const [blockedUsers, setBlockedUsers] = useState('');
  const [priority, setPriority] = useState('normal');
  const [requestType, setRequestType] = useState(projectId || bug || !canUseManagedSupport ? 'bug' : 'support');
  const [selectedProject, setSelectedProject] = useState(projectId || (projects.length === 1 ? projects[0].id : ''));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submissionKey = useRef('');
  const isBug = requestType === 'bug';
  const areaLabel = isBug ? 'Affected feature' : 'Affected system';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (isBug && !selectedProject) {
      setError('Choose the project this request belongs to.');
      return;
    }
    setBusy(true);
    submissionKey.current ||= requestId();
    const details = area.trim() ? areaLabel + ': ' + area.trim() + '\n\n' + description.trim() : description.trim();
    try {
      const result = await action(isBug ? 'report_issue' : 'get_support', {
        projectId: isBug ? selectedProject : undefined,
        title: title.trim(),
        description: details,
        impact: impact.trim(),
        affectedFeature: isBug ? area.trim() || undefined : undefined,
        affectedSystem: isBug ? undefined : area.trim() || undefined,
        steps: steps.trim() || undefined,
        device: device.trim() || undefined,
        blockedUsers: blockedUsers.trim() || undefined,
        priority: isBug ? 'normal' : priority,
        requestId: submissionKey.current,
      });
      navigate(result.ticket?.id ? '/portal/tickets/' + result.ticket.id : '/portal/support');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save this request.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="portal-view portal-form-view">
    <button className="portal-back" onClick={() => navigate('/portal/support')}><ArrowLeft size={16} /> Back</button>
    <Heading kicker="Help desk" title={isBug ? 'Report a project issue' : 'Get support'}
      copy="Give the Evolve team enough context to route this quickly. Never include passwords or access keys." />
    <form className="portal-form-card" onSubmit={submit}>
      {error && <div className="portal-alert error" role="alert">{error}</div>}
      {canUseManagedSupport && projects.length > 0 && <label className="portal-field">
        <span>Request type</span>
        <select value={requestType} onChange={event => { const next = event.target.value; setRequestType(next); if (next === 'support') setSelectedProject(''); }}>
          <option value="support">General support</option>
          <option value="bug">Project bug</option>
        </select>
      </label>}
      {isBug && <label className="portal-field">
        <span>Affected project</span>
        <select value={selectedProject} onChange={event => setSelectedProject(event.target.value)} required aria-label="Choose affected project">
          <option value="">Choose a project</option>
          {projects.map(project => <option key={project.id} value={project.id}>{projectName(project)}</option>)}
        </select>
      </label>}
      <Field label={isBug ? 'What is broken?' : 'What needs attention?'} value={title} onChange={setTitle}
        placeholder={isBug ? 'e.g. Team members cannot receive alerts' : 'e.g. We need help changing an account setting'} />
      <Field label="Details" value={description} onChange={setDescription}
        placeholder={isBug ? 'What happened, and what did you expect to happen?' : 'Include the steps, context, and the outcome you need.'} area />
      {!isBug && systemOptions.length > 0 ? <label className="portal-field">
        <span>Affected system</span>
        <select value={area} onChange={event => setArea(event.target.value)} required aria-label="Affected system">
          <option value="">Choose a system</option>
          {systemOptions.map(system => <option key={system} value={system}>{system}</option>)}
        </select>
      </label> : <Field label={areaLabel} value={area} onChange={setArea}
        placeholder={isBug ? 'e.g. Export report on mobile' : 'e.g. Mobile app, payments, or alerts'} />}
      <Field label="Business impact" value={impact} onChange={setImpact} placeholder="Who is blocked or affected?" />
      {isBug && <Field label="Steps to reproduce" value={steps} onChange={setSteps} placeholder="List the steps that lead to the issue." optional area />}
      <Field label="Device or browser" value={device} onChange={setDevice} placeholder="e.g. iPhone 15, Safari" optional />
      <Field label="Blocked users" value={blockedUsers} onChange={setBlockedUsers} placeholder="e.g. Two finance users" optional />
      {!isBug && <label className="portal-field"><span>Urgency</span>
        <select value={priority} onChange={event => setPriority(event.target.value)}>
          <option value="normal">Standard request</option><option value="high">Several people blocked</option><option value="critical">Critical business interruption</option>
        </select>
      </label>}
      <div className="portal-form-footer">
        <button className="portal-button primary" disabled={busy}>{busy ? <Spinner /> : <Send size={17} />}{busy ? 'Sending…' : isBug ? 'Report issue' : 'Send request'}</button>
      </div>
    </form>
  </div>;
}

function FeatureHistory({ features, projectId, navigate }: {
  features: Feature[]; projectId?: string; navigate: (route: string) => void;
}) {
  const back = projectId ? '/portal/features/new?project=' + encodeURIComponent(projectId) : '/portal/features';
  return <div className="portal-view portal-feature-flow portal-feature-history">
    <button type="button" className="portal-back" onClick={() => navigate(back)}>
      <ArrowLeft size={16} aria-hidden="true" /> Feature requests
    </button>
    {features.length ? <div className="portal-feature-list">
      {features.map(feature => <FeatureRow key={feature.id} item={feature} open={() => navigate('/portal/features/' + feature.id)} />)}
    </div> : <p className="portal-feature-flow-note">No feature requests yet.</p>}
  </div>;
}

function Feature({ item, orgId, canApprove, action, navigate }: { item: Feature; orgId: string; canApprove: boolean; action: PortalAction; navigate: (r: string) => void }) {
  const approval = canApprove && String(item.status).toLowerCase() === 'awaiting approval';
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reply, setReply] = useState('');
  const [replyBusy, setReplyBusy] = useState(false);
  const [replyError, setReplyError] = useState('');
  const replyKey = useRef('');
  const proposedCost = item.proposedCost ?? item.price;
  const proposedSchedule = item.proposedSchedule || item.schedule;
  const latestDecision = array<{ id?: string; decision?: string; comment?: string; actor?: string; createdAt?: string }>(item.decisions)[0];

  const decide = async (name: 'approve_feature' | 'request_feature_changes') => {
    setBusy(true);
    setError('');
    try {
      await action(name, {
        featureId: item.id,
        scopeRevision: item.scopeRevision ?? 0,
        comment: comment.trim(),
        requestId: requestId(),
        ...(name === 'approve_feature' && (proposedCost || proposedSchedule) ? { approval: true } : {}),
      });
      setComment('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save this decision.');
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!reply.trim()) return;
    setReplyBusy(true);
    setReplyError('');
    try {
      replyKey.current ||= requestId();
      await action('reply_feature', { featureId: item.id, message: reply.trim(), requestId: replyKey.current });
      setReply('');
      replyKey.current = '';
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Unable to send the clarification.');
    } finally {
      setReplyBusy(false);
    }
  };

  return (
    <div className="portal-view">
      <button className="portal-back" type="button" onClick={() => navigate('/portal/features/history')}><ArrowLeft size={16} aria-hidden="true" /> Previous requests</button>
      <div className="portal-feature-hero">
        <span className="portal-kicker">Feature request · {value(item.projectName, 'Project')}</span>
        <h1>{value(item.title, 'Feature request')}</h1>
        <Badge>{value(item.status, 'Submitted')}</Badge>
      </div>
      <div className="portal-detail-card">
        {error && <div className="portal-alert error" role="alert">{error}</div>}
        <p>{value(item.description || item.summary, 'The delivery lead will review this request and share the next step.')}</p>
        {array<Message>(item.messages).length > 0 && <div className="portal-feature-messages" aria-label="Feature clarification thread">
          {array<Message>(item.messages).map((message, index) => <div className="portal-feature-message" key={message.id || String(index)}><strong>{value(message.author, 'Evolve')}</strong><time>{ago(message.createdAt || message.created_at)}</time><p>{value(message.body || message.text)}</p></div>)}
        </div>}
        <form className="portal-feature-reply" onSubmit={sendReply}>
          <label className="portal-field"><span>Ask about this feature <small>Optional</small></span><textarea value={reply} onChange={event => setReply(event.target.value)} rows={3} placeholder="Ask for clarification about the scope or delivery." /></label>
          {replyError && <div className="portal-alert error" role="alert">{replyError}</div>}
          <button className="portal-button secondary small" disabled={replyBusy || !reply.trim()}>{replyBusy ? <Spinner /> : <Send size={16} />} Send clarification</button>
        </form>
        {item.users && <div className="portal-detail-callout"><span className="portal-label">Who would use it</span><strong>{item.users}</strong></div>}
        {item.impact && <div className="portal-detail-callout"><span className="portal-label">Expected impact</span><strong>{item.impact}</strong></div>}
        {(proposedCost || proposedSchedule || item.targetDate) && <div className="portal-scope-grid">
          {proposedCost && <div><span className="portal-label">Proposed cost</span><strong>{proposedCost}</strong></div>}
          {proposedSchedule && <div><span className="portal-label">Schedule impact</span><strong>{proposedSchedule}</strong></div>}
          {item.targetDate && <div><span className="portal-label">Target date</span><strong>{date(item.targetDate)}</strong></div>}
        </div>}
        {item.scopeRevision !== undefined && <div className="portal-detail-callout"><span className="portal-label">Scope revision</span><strong>Revision {item.scopeRevision}</strong></div>}
        {item.changeOrderRef && <div className="portal-detail-callout"><span className="portal-label">Change order</span><strong>{item.changeOrderRef}</strong></div>}
        {item.relatedTicketId && <button className="portal-text-button" onClick={() => navigate('/portal/tickets/' + item.relatedTicketId)}>View related issue <ArrowRight size={15} /></button>}
        {item.decisionReason && <div className="portal-detail-callout"><span className="portal-label">Latest decision note</span><strong>{item.decisionReason}</strong></div>}
        {latestDecision && <p className="portal-decision-note">Last decision: {value(latestDecision.decision, 'updated')} · {value(latestDecision.actor, 'Evolve')}{latestDecision.comment ? ` — ${latestDecision.comment}` : ''}</p>}
        {approval && <div className="portal-review-actions">
          <label className="portal-field"><span>Decision note <small>Optional</small></span><textarea value={comment} onChange={event => setComment(event.target.value)} rows={3} placeholder="Ask for a clarification or confirm the scope." /></label>
          <div className="portal-review-button-row">
            <button className="portal-button primary" onClick={() => void decide('approve_feature')} disabled={busy}><CheckCircle2 size={16} /> Approve scope</button>
            <button className="portal-button secondary" onClick={() => void decide('request_feature_changes')} disabled={busy}>Request changes</button>
          </div>
        </div>}
      </div>
      <Attachments orgId={orgId} entity="feature" parentId={item.id} />
    </div>
  );
}
function PlanSummary({ plan }: { plan: Plan }) {
  const total = Number(plan.includedHours ?? plan.hoursIncluded ?? 0);
  const used = Number(plan.hoursUsed ?? 0);
  const remaining = plan.hoursRemaining ?? Math.max(0, total - used);
  const visits = plan.includedVisits ?? plan.visitsIncluded;
  const starts = plan.coverageStart || plan.startsAt;
  const ends = plan.coverageEnd || plan.endsAt;

  return <section className="portal-plan-summary" aria-labelledby="portal-plan-name">
    <div className="portal-plan-banner">
      <div>
        <p className="portal-plan-caption">Service plan</p>
        <h2 id="portal-plan-name">{value(plan.planName || plan.name || plan.plan, 'Managed support')}</h2>
        {(starts || ends) && <p className="portal-plan-period">
          {starts && ends ? date(starts) + ' – ' + date(ends) : starts ? 'From ' + date(starts) : 'Until ' + date(ends || undefined)}
        </p>}
      </div>
      <Badge>{plan.active === false ? 'Inactive' : value(plan.status, 'Active')}</Badge>
    </div>
    <div className="portal-plan-allowances">
      <div>
        <p>Support hours left</p>
        <strong>{remaining}<span> h</span></strong>
        {total > 0 && <progress className="portal-plan-progress" aria-label="Support hours used" value={Math.max(0, Math.min(total, used))} max={total} />}
        <small>{used} h used of {total} h</small>
      </div>
      <div>
        <p>Visits used</p>
        <strong>{plan.visitsUsed ?? 0}{visits !== undefined && <span> of {visits}</span>}</strong>
      </div>
    </div>
  </section>;
}

function PlanCoverage({ plan }: { plan: Plan }) {
  const hours = supportHours(plan);
  const systems = array<string>(plan.systems);
  return <section className="portal-service-panel portal-coverage-panel" aria-labelledby="portal-coverage-heading">
    <div className="portal-panel-heading">
      <h2 id="portal-coverage-heading">Coverage</h2>
      <CoverageStatus plan={plan} />
    </div>
    <dl className="portal-coverage-details">
      <div><dt>Support hours</dt><dd>{hours || 'As agreed in your service plan'}</dd></div>
      {(plan.calendar?.timezone || plan.timezone) && <div>
        <dt>Time zone</dt><dd>{plan.calendar?.timezone || plan.timezone}</dd>
      </div>}
      {plan.availability?.dueAt && <div>
        <dt>Response target</dt><dd>{dateTime(plan.availability.dueAt, plan.timezone)}</dd>
      </div>}
      {(plan.phone || plan.email) && <div className="portal-coverage-contacts">
        <dt>Service contacts</dt>
        <dd>
          {plan.phone && <a href={'tel:' + plan.phone}>{plan.phone}</a>}
          {plan.email && <a href={'mailto:' + plan.email}>{plan.email}</a>}
        </dd>
      </div>}
    </dl>
    {systems.length > 0 && <div className="portal-covered-systems">
      <h3>Covered systems</h3>
      <ul>{systems.map(system => <li key={system}>{system}</li>)}</ul>
    </div>}
  </section>;
}

function ServiceReport({ report, downloadUrl }: { report?: MonthlyReport | null; downloadUrl?: string }) {
  const month = report?.month;
  const reportPeriod = month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ? new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(month + '-01T00:00:00Z'))
    : month;
  const compliance = report?.responseCompliance;
  const recommendations = array<string>(report?.recommendations);

  return <section className="portal-service-panel portal-report-panel" aria-labelledby="portal-report-heading">
    <div className="portal-panel-heading">
      <h2 id="portal-report-heading">Monthly report</h2>
      {reportPeriod && <p>{reportPeriod}</p>}
    </div>
    {report && <dl className="portal-report-metrics">
      <div><dt>Tickets</dt><dd>{report.ticketCount ?? '—'}</dd></div>
      <div><dt>Within target</dt><dd>{typeof compliance === 'number' ? compliance + '%' : compliance || '—'}</dd></div>
      <div><dt>Hours used</dt><dd>{report.hoursUsed ?? '—'}</dd></div>
    </dl>}
    {recommendations.length > 0 && <ul className="portal-report-notes">
      {recommendations.map(note => <li key={note}>{note}</li>)}
    </ul>}
    {downloadUrl && <a className="portal-button secondary" href={downloadUrl}>
      <FileText size={16} aria-hidden="true" /> Download monthly CSV
    </a>}
  </section>;
}

function AccountPlan({ ws, navigate, action }: { ws: Workspace; navigate: (route: string) => void; action: PortalAction }) {
  const plan = ws.servicePlan;
  const reportUrl = plan?.reportUrl || plan?.csvUrl;
  return <div className="portal-account-plan">
    <div className="portal-account-stack">
      {plan ? <>
        <PlanSummary plan={plan} />
        <PlanCoverage plan={plan} />
      </> : <section className="portal-service-panel">
        <h2>Service plan</h2>
        <p className="portal-panel-note">No managed support plan is linked to this workspace.</p>
      </section>}
    </div>
    <div className="portal-account-stack">
      {(plan?.monthlyReport || reportUrl) && <ServiceReport report={plan?.monthlyReport} downloadUrl={reportUrl} />}
      <section className="portal-service-panel portal-workspace-panel" aria-labelledby="portal-account-workspace">
        <h2 id="portal-account-workspace">Workspace</h2>
        <p>{ws.organization.name}</p>
        <button className="portal-workspace-link" type="button" onClick={() => navigate('/portal/recommend')}>
          Recommend Evolve <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>
      {ws.organization.role === 'admin' && <PortalTeam members={ws.members || []} projects={ws.projects || []} action={action} />}
    </div>
  </div>;
}
function Recommend({ ws, navigate }: { ws: Workspace; navigate: (route: string) => void }) {
  const [notice, setNotice] = useState('');
  const code = ws.referralCode;
  const link = ws.referralUrl || (code ? location.origin + '/refer/' + code : '');
  return <div className="portal-view portal-recommend-view">
    <button className="portal-back" onClick={() => navigate('/portal/account/plan')}><ArrowLeft size={16} aria-hidden="true" /> Account</button>
    <div className="portal-recommend-card">
      <h1>Recommend Evolve</h1>
      <p>Share this link so another business can learn about Evolve and make their own enquiry.</p>
      {link ? <div className="portal-referral-box">
        <span>{link}</span>
        <button className="portal-button primary small" onClick={async () => {
          try { await navigator.clipboard.writeText(link); setNotice('Link copied.'); }
          catch { setNotice('Select the link to copy it.'); }
        }}>Copy link</button>
      </div> : <p>Your referral link is unavailable.</p>}
      {notice && <p role="status">{notice}</p>}
    </div>
  </div>;
}

export default function ClientPortal({ path = '/portal' }: { path?: string }) {
  const [session, setSession] = useState<Session | null>(null); const [ws, setWs] = useState<Workspace | null>(null); const [org, setOrg] = useState(''); const [loading, setLoading] = useState(true); const [wsLoading, setWsLoading] = useState(false); const [error, setError] = useState(''); const [mobile, setMobile] = useState(false); const [config, setConfig] = useState<PortalConfig | null>(null); const workspaceRequest = useRef(0);
  const parts = path.replace(/\/+$/, '').split('/'); const section = parts[2] || 'home'; const id = parts[3]; const invitePage = section === 'invite'; const invite = invitePage ? new URLSearchParams(window.location.hash.slice(1)).get('token') || undefined : undefined; const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams(); const projectParam = params.get('project') || undefined;
  const orgs = session?.organizations || [];
  const requestedOrg = section === 'projects' && id ? params.get('workspace') : null;
  const orgId = orgs.find(item => item.id === requestedOrg)?.id || org || orgs[0]?.id || '';
  const currentOrg = orgs.find(item => item.id === orgId);
  const canStart = !orgs.length || orgs.some(item => item.role === 'admin');
  const softwareEnabled = config?.softwareRequests === true;
  const googleSignIn = config?.googleSignIn === true;
  const googleFeedback = googleSignInMessage(params.get('google'));
  const getSession = useCallback(async () => {
    const next = await api<Session>('/api/portal/session');
    let remembered = '';
    try { remembered = sessionStorage.getItem('evx.workspace:' + next.user.id) || ''; } catch {}
    setSession(next);
    setOrg(current => [current, remembered].find(id => next.organizations.some(item => item.id === id)) || next.organizations[0]?.id || '');
    return next;
  }, []);
  useEffect(() => {
    if (requestedOrg && session?.organizations.some(item => item.id === requestedOrg)) setOrg(requestedOrg);
  }, [requestedOrg, session]);
  useEffect(() => {
    if (session && orgId && session.organizations.some(item => item.id === orgId)) {
      try { sessionStorage.setItem('evx.workspace:' + session.user.id, orgId); } catch {}
    }
  }, [orgId, session]);
  const getWorkspace = useCallback(async (idToLoad = orgId) => { if (!idToLoad) return; const request = ++workspaceRequest.current; setWsLoading(true); try { const next = await api<Workspace>('/api/portal/workspace?orgId=' + encodeURIComponent(idToLoad)); if (request !== workspaceRequest.current) return; setWs(next); setError(''); } catch (err) { if (request === workspaceRequest.current) setError(err instanceof Error ? err.message : 'Workspace unavailable.'); } finally { if (request === workspaceRequest.current) setWsLoading(false); } }, [orgId]);
  useEffect(() => { let live = true; setLoading(true); getSession().catch(err => { if (live && err instanceof PortalError && err.status !== 401) setError(err.message); }).finally(() => { if (live) setLoading(false); }); return () => { live = false; }; }, [getSession]);
  useEffect(() => {
    const controller = new AbortController();
    api<PortalConfig>('/api/portal/config', { signal: controller.signal })
      .then(next => { if (!controller.signal.aborted) setConfig(next); })
      .catch(() => { if (!controller.signal.aborted) setConfig({ demoAvailable: false, softwareRequests: false }); });
    return () => controller.abort();
  }, []);
  useEffect(() => { if (session && orgId) void getWorkspace(orgId); }, [session, orgId, getWorkspace]);
  const login = async (email: string, password: string) => {
    await api('/api/portal/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    await getSession();
    if (softwareEnabled && params.get('return') === 'start') {
      history.replaceState({}, '', '/portal/start');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };
  const acceptInvite = async (password?: string) => {
    if (!invite) throw new PortalError('That invitation link is missing its token.');
    const next = await api<Session & { organizationId: string }>('/api/portal/invite/accept', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: invite, password }),
    });
    workspaceRequest.current += 1;
    setWs(null);
    setWsLoading(true);
    setSession(next);
    setOrg(next.organizationId);
    history.replaceState({}, '', '/portal');
    window.dispatchEvent(new PopStateEvent('popstate'));
  };
  const demo = async () => { const credentials = await api<{ email: string; password: string }>('/api/portal/demo', { method: 'POST' }); await login(credentials.email, credentials.password); };
  const logout = async () => {
    try { await api('/api/portal/logout', { method: 'POST' }); }
    catch (cause) {
      if (!(cause instanceof PortalError && cause.status === 401)) {
        setMobile(false);
        setError(cause instanceof Error ? cause.message : 'You could not be signed out. Try again.');
        return;
      }
    }
    workspaceRequest.current += 1;
    setSession(null);
    setWs(null);
    setOrg('');
    setError('');
    setMobile(false);
  };
  const navigate = useCallback((route: string, replace = false) => {
    if (replace) history.replaceState(history.state, '', route);
    else history.pushState({ portalFrom: location.pathname + location.search }, '', route);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo({ top: 0, behavior: 'instant' });
    setMobile(false);
  }, []);
  const action = async (name: string, fields: Record<string, unknown>, showGlobalError = true): Promise<ActionResult> => {
    try {
      const result = await api<ActionResult>('/api/portal/actions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orgId, action: name, ...fields }),
      });
      await getWorkspace(orgId);
      return result;
    } catch (err) {
      if (showGlobalError) setError(err instanceof Error ? err.message : 'The action could not be saved.');
      throw err;
    }
  };
  const changeOrg = (nextOrg: string) => {
    if (nextOrg === orgId) return;
    workspaceRequest.current += 1;
    setWs(null);
    setError('');
    setWsLoading(true);
    setOrg(nextOrg);
    navigate('/portal');
  };
  const openSoftwareProject = async (projectId: string, nextOrg: string) => {
    const refreshed = await getSession();
    if (!refreshed.organizations.some(item => item.id === nextOrg)) throw new PortalError('You do not have access to this project.');
    setOrg(nextOrg);
    navigate('/portal/projects/' + encodeURIComponent(projectId) + '?workspace=' + encodeURIComponent(nextOrg));
  };
  const project = ws?.projects?.find(p => p.id === id);
  const ticket = ws?.tickets?.find(t => t.id === id);
  const feature = ws?.features?.find(f => f.id === id);
  const stepSegment = parts[4];
  const featureStep = section === 'features' && id === 'new' && isFeatureRequestStep(stepSegment) ? stepSegment : undefined;
  const featureEntry = section === 'features' && (!id || (id === 'new' && !featureStep));
  const featureHistory = section === 'features' && id === 'history';
  const featureProjectId = ws?.projects.some(item => item.id === projectParam) ? projectParam : undefined;
  const active = ['projects', 'requests', 'start'].includes(section) || (!orgId && section !== 'account') ? 'projects' : section === 'support' || section === 'tickets' ? 'support'
    : section === 'features' ? 'features' : section === 'account' || section === 'recommend' ? 'account' : 'home';
  const mainTitles = { home: 'Overview', projects: 'Projects', support: 'Support', features: 'Feature requests', account: 'Account & plan' };
  let title = mainTitles[active];
  if (section === 'projects' && id) title = 'Project details';
  if (section === 'support' && id === 'new') title = 'New request';
  if (section === 'tickets') title = 'Ticket details';
  if (featureStep) title = 'Request a feature';
  if (featureHistory) title = 'Previous requests';
  if (feature) title = 'Feature request';
  if (section === 'recommend') title = 'Recommend Evolve';
  const titleInHeader = section === 'home' || section === 'account' || (section === 'support' && !id) || featureEntry || featureHistory;
  const viewingPlan = section === 'account' && id === 'plan';
  if (loading || (!config && ['start', 'recover', 'requests'].includes(section))) {
    return <div className="portal-loading"><Brand /><Spinner /><p>Opening your workspace…</p></div>;
  }
  const token = typeof window === 'undefined' ? undefined : new URLSearchParams(window.location.hash.slice(1)).get('token') || undefined;
  if (softwareEnabled && (section === 'recover' || (section === 'start' && (!session || id === 'verify')))) {
    const mode = section === 'recover' ? 'recover' : 'register';
    return <PortalIdentity key={mode + ':' + (id || '')} api={api} mode={mode} token={token} googleSignIn={googleSignIn} googleFeedback={googleFeedback} onComplete={async kind => {
      await getSession();
      navigate(kind === 'register' ? '/portal/start' : '/portal', true);
    }} />;
  }
  if (!session || invitePage) return <Login onLogin={login} onAcceptInvite={acceptInvite} onDemo={demo} invitePage={invitePage} invite={invite} signedIn={session?.user} demoAvailable={config?.demoAvailable === true} softwareRequests={softwareEnabled} googleSignIn={googleSignIn} googleFeedback={googleFeedback} startProject={params.get('return') === 'start'} />;
  const personalSettings = <PortalAccountSettings key={session.user.id} user={session.user} load={loadAccountSettings} save={saveAccountSettings}
    onProfileSaved={user => setSession(current => current?.user.id === user.id ? { ...current, user } : current)} logout={logout}
    canRecoverPassword={softwareEnabled} googleFeedback={googleFeedback}
    connectGoogle={googleSignIn ? async () => {
      const { url } = await api<{ url: string }>('/api/portal/auth/google/link', { method: 'POST' });
      window.location.assign(url);
    } : undefined} />;
  let softwareContent: ReactNode;
  if (softwareEnabled && section === 'start' && canStart) {
    title = 'Start a software project';
    softwareContent = <StartSoftwareRequest api={api} navigate={navigate} organizations={orgs} currentOrg={orgId} contact={session.user} />;
  } else if (softwareEnabled && section === 'requests' && id) {
    title = 'Software request';
    softwareContent = <OpenSoftwareRequest key={id} id={id} api={api} navigate={navigate} organizations={orgs} contact={session.user} onProject={openSoftwareProject} />;
  } else if (softwareEnabled && section === 'start') {
    title = 'Start a software project';
    softwareContent = <div className="portal-view portal-software-view"><h1>Ask your workspace administrator</h1>
      <p>A workspace administrator can start a software project for your organisation.</p>
      <SiteLink className="portal-button secondary" to="/portal/projects">Back to Projects</SiteLink>
    </div>;
  } else if ((softwareEnabled && section === 'requests') || !orgId) {
    title = section === 'account' ? 'Account' : 'Project requests';
    softwareContent = section === 'account' ? <div className="portal-view portal-account-view">{personalSettings}</div>
      : softwareEnabled ? <SoftwareRequestsList api={api} navigate={navigate} standalone canStart={canStart} />
      : <div className="portal-view portal-software-view"><h1>Workspace unavailable</h1><p>Contact Evolve if you need access to an organisation.</p></div>;
  }
  if (!softwareContent && (!ws || ws.organization.id !== orgId)) {
    return <div className="portal-loading"><Brand />{wsLoading || !error
      ? <Spinner /> : <><p>{error}</p><button className="portal-button secondary" onClick={() => void getWorkspace(orgId)}>Try again</button></>}</div>;
  }
  const featureDraftKey = ['evx.feature-draft', session.user.id, ws?.organization.id, featureProjectId || 'all'].join(':');
  return (
    <div className="portal-app">
      <Sidebar active={active} navigate={navigate} logout={logout} user={session.user} workspace={currentOrg} mobile={mobile} setMobile={setMobile}
        shortcuts={<WorkspaceMenu workspace={ws?.organization.id === orgId ? ws : undefined} softwareEnabled={softwareEnabled}
          canStart={canStart} projectId={project?.id || ticket?.projectId || feature?.projectId || featureProjectId} path={path + window.location.search} navigate={navigate} />} />
      <div className="portal-content">
        <Topbar title={title} pageHeading={softwareContent ? section === 'account' : titleInHeader} menu={() => setMobile(true)} navigate={navigate} user={session.user} />
        <div className="portal-main" id="portal-main">
          {error && (
            <div className="portal-alert error portal-global-alert" role="alert">
              {error}
              <button onClick={() => setError('')} aria-label="Dismiss"><X size={16} /></button>
            </div>
          )}
          {softwareContent}
          {!softwareContent && ws && <>
          {section === 'home' && <Home ws={ws} canStartProject={softwareEnabled && canStart} navigate={navigate} />}
          {section === 'projects' && !id && <Projects ws={ws} navigate={navigate} softwareRequests={softwareEnabled} canStart={canStart} />}
          {section === 'projects' && id && project && <Project key={project.id} project={project} ws={ws} navigate={navigate} action={(name, fields) => action(name, fields, false)} />}
          {section === 'support' && !id && <Support ws={ws} navigate={navigate} />}
          {section === 'support' && id === 'new' && <SupportRequestForm projectId={projectParam} bug={params.get('kind') === 'bug'} projects={array<Project>(ws.projects)} systemOptions={array<string>(ws.servicePlan?.systems)} canUseManagedSupport={managedSupportEnabled(ws)} navigate={navigate} action={action} />}
          {section === 'tickets' && id && ticket && <Ticket key={ticket.id} ticket={ticket} orgId={orgId} timezone={ws.servicePlan?.timezone} action={action} navigate={navigate} />}
          {featureEntry && <FeatureRequestEntry projectId={featureProjectId} canStart={ws.projects.length > 0} navigate={navigate} />}
          {featureHistory && <FeatureHistory features={array<Feature>(ws.features)} projectId={featureProjectId} navigate={navigate} />}
          {featureStep && <FeatureRequestWizard key={featureDraftKey} requestedStep={featureStep}
            projectId={featureProjectId} draftKey={featureDraftKey} projects={ws.projects.map(item => ({ id: item.id, name: projectName(item) }))}
            navigate={navigate} submitRequest={fields => action('request_feature', fields, false)} />}
          {section === 'features' && feature && <Feature key={feature.id} item={feature} orgId={orgId} canApprove={ws.projects.some(project => project.id === feature.projectId && project.canApprove)} action={action} navigate={navigate} />}
          {section === 'account' && <div className="portal-view portal-account-view">
            <nav className="portal-account-views" aria-label="Account sections">
              <SiteLink to="/portal/account" aria-current={!viewingPlan ? 'page' : undefined}>Personal</SiteLink>
              <SiteLink to="/portal/account/plan" aria-current={viewingPlan ? 'page' : undefined}>Workspace & plan</SiteLink>
            </nav>
            {viewingPlan && orgs.length > 1 && <details className="portal-software-panel portal-workspace-options">
              <summary>Switch workspace</summary>
              <ul>{orgs.map(item => <li key={item.id}><button type="button" className="portal-button secondary mini"
                aria-current={item.id === orgId ? 'true' : undefined} onClick={() => changeOrg(item.id)}>{item.name}</button></li>)}</ul>
            </details>}
            {viewingPlan ? <AccountPlan ws={ws} navigate={navigate} action={action} /> : personalSettings}
          </div>}
          {section === 'recommend' && <Recommend ws={ws} navigate={navigate} />}
          {((section === 'projects' && id && !project) || (section === 'features' && !featureEntry && !featureHistory && !featureStep && !feature) || (section === 'tickets' && !ticket)) &&
            <div className="portal-view"><Heading kicker="" title="Item unavailable" copy="This item is unavailable in the selected organisation." action={<button className="portal-button secondary" onClick={() => navigate('/portal')}>Back to overview</button>} /></div>}
          </>}
        </div>
        {!mobile && <nav className={orgId ? "portal-mobile-nav" : "portal-mobile-nav portal-mobile-nav-requests"} aria-label="Mobile workspace navigation">
          {orgId && <button className={active === 'home' ? 'active' : ''} onClick={() => navigate('/portal')}><HomeIcon size={19} /><span>Home</span></button>}
          <button className={active === 'projects' ? 'active' : ''} onClick={() => navigate(orgId ? '/portal/projects' : '/portal/requests')}><BriefcaseBusiness size={19} /><span>Projects</span></button>
          {orgId && <button className={active === 'support' ? 'active' : ''} onClick={() => navigate('/portal/support')}><Headphones size={19} /><span>Support</span></button>}
          <button className={active === 'account' ? 'active' : ''} onClick={() => navigate('/portal/account')}><UserRound size={19} /><span>Account</span></button>
        </nav>}
      </div>
    </div>
  );
}
