import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Mail, Plus } from 'lucide-react';
import { Brand } from '../Brand';
import { SiteLink } from '../SiteLink';
import { GoogleSignIn } from './GoogleSignIn';
import { createPortalRequestId, PortalField } from './PortalForm';
import { projectDate, softwareBriefLabels } from './softwareRequestTypes';
import type { SoftwareBrief, SoftwareRequest, SoftwareRequestStatus, SoftwareRequestSummary } from './softwareRequestTypes';
import './portal-software-requests.css';

type PortalApi = <T>(path: string, init?: RequestInit) => Promise<T>;
type Navigate = (path: string, replace?: boolean) => void;
type Organization = { id: string; name: string; role?: string };
type Contact = { name: string; email: string };

const path = '/api/portal/software-requests';
const post = <T,>(api: PortalApi, url: string, body: object) => api<T>(url, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
const failure = (error: unknown) => error instanceof Error ? error.message : 'Please try again.';
const heading = ['About your organisation', 'What do you want to build?', 'Timing and priorities', 'Review your brief'];
const nextActions: Record<SoftwareRequestStatus, string> = {
  draft: 'Continue your brief when you’re ready.',
  submitted: 'Evolve will assign someone to review your brief.',
  reviewing: 'Evolve is reviewing the brief and will share the next step here.',
  needs_input: 'Reply to Evolve’s latest question to keep the review moving.',
  proposal: 'Review Evolve’s proposal and tell us whether you want to proceed.',
  kickoff: 'Evolve is confirming the agreement and preparing your project.',
  started: 'Open your project to see milestones, updates and reviews.',
  closed: 'See Evolve’s reason in the request history.',
  withdrawn: 'You can start another request whenever you’re ready.',
};

export function PortalIdentity({ api, mode, token, googleSignIn, googleFeedback, onComplete }: {
  api: PortalApi; mode: 'register' | 'recover'; token?: string; onComplete: (mode: 'register' | 'recover') => Promise<void>;
  googleSignIn?: boolean; googleFeedback?: string;
}) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const registration = mode === 'register';
  const offerGoogle = registration && !token && googleSignIn;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (token) {
        await post(api, '/api/portal/onboarding/complete', { purpose: mode, token, name, password });
        await onComplete(mode);
      } else {
        const response = await post<{ previewPath?: string }>(api, '/api/portal/onboarding/email', { email, purpose: mode });
        setPreview(response.previewPath || '');
        setSent(true);
      }
    } catch (cause) { setError(failure(cause)); }
    finally { setBusy(false); }
  }

  return <div className="portal-auth portal-identity">
    <div className="portal-identity-content">
      <Brand />
      <div className="portal-identity-icon"><Mail size={23} aria-hidden="true" /></div>
      <h1>{token ? registration ? 'Set up your account' : 'Choose a new password' : registration ? 'Start a software project' : 'Reset your password'}</h1>
      <p>{token ? 'Save your password to continue to the portal.' : registration
        ? offerGoogle ? 'Create an account to send your project brief and follow Evolve’s review.'
          : 'Verify your work email to save a brief and follow Evolve’s review.'
        : 'Enter your work email to request a private reset link.'}</p>
      {offerGoogle && !sent && <div className="portal-google-options">
        <GoogleSignIn startProject />
        <span>Or continue with email</span>
      </div>}
      {offerGoogle && googleFeedback && <p role="alert" className="portal-alert error">{googleFeedback}</p>}
      {sent ? <div className="portal-identity-feedback" role="status">
        <strong>Check your inbox</strong>
        <p>If this address can continue, you’ll receive a link. Already have an account? Sign in or reset your password.</p>
        {preview && <a className="portal-button primary" href={preview}>Open local email preview</a>}
        <button className="portal-button secondary" type="button" onClick={() => { setSent(false); setPreview(''); }}>Use another email</button>
      </div> : <form onSubmit={submit} className="portal-software-form">
        {token ? <>
          {registration && <PortalField label="Full name" value={name} onChange={setName} maxLength={120} autoComplete="name" />}
          <PortalField label={registration ? 'Password' : 'New password'} value={password} onChange={setPassword} type="password" minLength={10} maxLength={128} autoComplete="new-password" />
        </> : <PortalField label="Work email" value={email} onChange={setEmail} type="email" maxLength={200} autoComplete="email" />}
        <button className="portal-button primary" disabled={busy}>{busy ? 'Please wait…' : token ? 'Save password' : 'Send me a link'}</button>
      </form>}
      {error && <p role="alert" className="portal-alert error">{error}</p>}
      <div className="portal-identity-links">
        <SiteLink to={registration ? '/portal?return=start' : '/portal'}>Sign in</SiteLink>
        {token ? <SiteLink to={registration ? '/portal/start' : '/portal/recover'}>Request a new link</SiteLink> : registration && <SiteLink to="/portal/recover">Reset password</SiteLink>}
      </div>
    </div>
  </div>;
}

function useSoftwareData<T>(api: PortalApi, url: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    api<T>(url, { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setData(result);
    }).catch(cause => { if (!controller.signal.aborted) setError(failure(cause)); });
    return () => controller.abort();
  }, [api, url, attempt]);
  return { data, error, reload: () => setAttempt(count => count + 1) };
}

function LoadingRequest({ error, reload }: { error: string; reload: () => void }) {
  return error ? <div className="portal-software-empty">
    <p className="portal-alert error" role="alert">{error}</p>
    <button className="portal-button secondary" onClick={reload}>Try again</button>
  </div> : <p className="portal-software-muted" role="status">Loading requests…</p>;
}

export function SoftwareRequestsList({ api, navigate, standalone = false, orgId, canStart = true }: {
  api: PortalApi; navigate: Navigate; standalone?: boolean; orgId?: string; canStart?: boolean;
}) {
  const { data, error, reload } = useSoftwareData<{ requests: SoftwareRequestSummary[] }>(api, path);
  const requests = data?.requests.filter(item => !orgId || item.orgId === orgId || !item.orgId);
  const label = 'Project requests';
  if (!standalone && !requests?.length && !error) return null;
  return <section className={standalone ? 'portal-view portal-software-view' : 'portal-software-index'} aria-label={label}>
    <div className="portal-software-list-heading">
      {standalone ? <h1>{label}</h1> : <h2>{label}</h2>}
      {standalone && canStart && <button className="portal-button primary" onClick={() => navigate('/portal/start')}><Plus size={17} aria-hidden="true" /> Start a software project</button>}
      {!standalone && <SiteLink className="portal-text-button" to="/portal/requests">View all requests</SiteLink>}
    </div>
    {error || !requests ? <LoadingRequest error={error} reload={reload} /> : requests.length ? <ul className="portal-software-list">
      {requests.map(item => <li key={item.id}>
        <button className="portal-software-row" type="button" onClick={() => navigate('/portal/requests/' + item.id)}>
          <span><strong>{item.title || 'Untitled software brief'}</strong><small>{item.organizationName || 'Your organisation'}{item.status !== 'draft' && ' · ' + item.reference}</small></span>
          <span className="portal-software-status" data-status={item.status}>{item.statusLabel}</span><ArrowRight size={17} aria-hidden="true" />
        </button>
      </li>)}
    </ul> : <div className="portal-software-empty"><BriefcaseBusiness size={22} aria-hidden="true" /><p>Your drafts and submitted software briefs will appear here.</p></div>}
  </section>;
}

function BriefOverview({ brief }: { brief: Partial<SoftwareBrief> }) {
  return <dl className="portal-software-facts">{softwareBriefLabels.filter(([key]) => brief[key]).map(([key, label]) =>
    <div key={key}><dt>{label}</dt><dd>{brief[key]}</dd></div>)}</dl>;
}

function SoftwareBriefForm({ api, navigate, draft, organizations, currentOrg, contact, reload }: {
  api: PortalApi; navigate: Navigate; draft?: SoftwareRequest; organizations: Organization[];
  currentOrg?: string; contact: Contact; reload?: () => void;
}) {
  const draftKey = useRef(createPortalRequestId());
  const workspaces = organizations.filter(item => item.role === 'admin');
  const [selectedOrg, setSelectedOrg] = useState(draft?.orgId || (workspaces.some(item => item.id === currentOrg) ? currentOrg : '') || workspaces[0]?.id || '');
  const orgName = workspaces.find(item => item.id === selectedOrg)?.name;
  const [brief, setBrief] = useState<Partial<SoftwareBrief>>(draft?.brief ?? {});
  const [step, setStep] = useState(draft?.step || 1);
  const [privacy, setPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [version, setVersion] = useState(draft?.version || 0);
  const top = useRef<HTMLHeadingElement>(null);

  function edit(next: number) {
    setStep(next);
    requestAnimationFrame(() => top.current?.focus());
  }

  async function update(action: 'save' | 'submit' | 'delete', nextStep = step, exit = false) {
    setBusy(true);
    setError('');
    try {
      if (!draft) {
        const result = await post<{ request: SoftwareRequest }>(api, path, {
          draftKey: draftKey.current, orgId: selectedOrg || null, step: nextStep, brief,
        });
        navigate(exit ? '/portal/requests' : '/portal/requests/' + result.request.id, !exit);
        return;
      }
      const result = await post<{ request: SoftwareRequest | null }>(api, path + '/' + draft.id, {
        action, version, step: nextStep, brief, privacyAccepted: privacy,
      });
      if (action === 'delete' || exit) navigate('/portal/requests');
      else if (action === 'submit') reload?.();
      else if (result.request) {
        setVersion(result.request.version);
        edit(nextStep);
      }
    } catch (cause) { setError(failure(cause)); }
    finally { setBusy(false); }
  }

  function field(key: keyof SoftwareBrief, options: Partial<Pick<Parameters<typeof PortalField>[0], 'area' | 'type' | 'optional' | 'maxLength' | 'placeholder'>> = {}) {
    const label = softwareBriefLabels.find(([name]) => name === key)?.[1] || key;
    return <PortalField label={label} value={brief[key] || ''} onChange={value => setBrief(current => ({ ...current, [key]: value }))} {...options} />;
  }

  return <div className="portal-view portal-software-view">
    <button className="portal-back" type="button" onClick={() => step > 1 ? edit(step - 1) : navigate('/portal/requests')}><ArrowLeft size={16} aria-hidden="true" /> {step > 1 ? 'Previous step' : 'Project requests'}</button>
    <div className="portal-software-step">
      <span>Step {step} of {heading.length}</span>
      <ol aria-label="Brief progress" className="portal-brief-stages">
        {['Organisation', 'Project', 'Priorities', 'Review'].map((label, index) =>
          <li key={label} aria-current={index + 1 === step ? 'step' : undefined} data-complete={index + 1 < step}>{label}</li>)}
      </ol>
    </div>
    <h1 ref={top} tabIndex={-1}>{heading[step - 1]}</h1>
    <form className="portal-software-form" onSubmit={event => { event.preventDefault(); void update(step === 4 ? 'submit' : 'save', step === 4 ? step : step + 1); }}>
      {step === 1 && <>
        {!draft && workspaces.length > 0 && <label className="portal-field"><span>Workspace</span>
          <select value={selectedOrg} onChange={event => setSelectedOrg(event.target.value)}>
            {workspaces.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            <option value="">A new organisation</option>
          </select>
        </label>}
        {selectedOrg ? <p className="portal-software-contact"><strong>Organisation</strong>{orgName || draft?.organizationName}</p>
          : field('organizationName', { maxLength: 160 })}
        <p className="portal-software-contact"><strong>Contact</strong>{contact.name} · {contact.email}</p>
        {field('contactRole', { optional: true, maxLength: 160 })}
        {field('contactMethod', { optional: true, maxLength: 160 })}
      </>}
      {step === 2 && <>
        {field('title', { maxLength: 160, placeholder: 'e.g. Inventory management platform' })}
        {field('problem', { area: true, maxLength: 3500 })}
        {field('users', { maxLength: 600 })}
        {field('buildType', { optional: true, maxLength: 160, placeholder: 'Web app, mobile app, internal tool or not sure yet' })}
        {field('tools', { optional: true, maxLength: 1000 })}
        {field('exampleUrl', { optional: true, type: 'url', maxLength: 2000 })}
      </>}
      {step === 3 && <>
        {field('priority', { area: true, maxLength: 1500, placeholder: 'If you’re unsure, tell us what is most urgent today.' })}
        {field('targetDate', { optional: true, type: 'date' })}
        {field('budget', { optional: true, maxLength: 160, placeholder: 'A range or not sure yet' })}
        {field('dependencies', { optional: true, area: true, maxLength: 1200 })}
      </>}
      {step === 4 && <>
        <BriefOverview brief={brief} />
        <label className="portal-software-check"><input type="checkbox" required checked={privacy} onChange={event => setPrivacy(event.target.checked)} />
          <span>I acknowledge Evolve’s <a href="/privacy" target="_blank" rel="noreferrer">privacy notice</a>.</span></label>
      </>}
      {error && <p className="portal-alert error" role="alert">{error}</p>}
      <div className="portal-software-controls">
        <button className="portal-button primary" disabled={busy}>{busy ? 'Saving…' : step === 4 ? 'Submit brief' : 'Continue'}<ArrowRight size={17} aria-hidden="true" /></button>
        <button className="portal-button secondary" type="button" disabled={busy} onClick={() => void update('save', step, true)}>Save and exit</button>
      </div>
    </form>
    {draft && <div className="portal-software-remove">
      {confirmDelete ? <><span>Delete this draft?</span><button className="portal-text-button" disabled={busy} onClick={() => void update('delete')}>Delete draft</button><button className="portal-text-button" onClick={() => setConfirmDelete(false)}>Cancel</button></>
        : <button className="portal-text-button" type="button" onClick={() => setConfirmDelete(true)}>Delete draft</button>}
    </div>}
  </div>;
}

export function StartSoftwareRequest(props: {
  api: PortalApi; navigate: Navigate; organizations: Organization[]; currentOrg?: string; contact: Contact;
}) {
  return <SoftwareBriefForm {...props} />;
}

function SoftwareRequestDetail({ item, api, navigate, onProject, onUpdate }: {
  item: SoftwareRequest; api: PortalApi; navigate: Navigate;
  onProject: (projectId: string, orgId: string) => Promise<void>; onUpdate: (item: SoftwareRequest) => void;
}) {
  const [action, setAction] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canWrite = item.canRespond && !['started', 'closed', 'withdrawn'].includes(item.status);
  const proposal = item.proposals[0];
  const title = item.title || 'Software request';

  async function run(name: string) {
    setBusy(true);
    setError('');
    try {
      const { request } = await post<{ request: SoftwareRequest }>(api, path + '/' + item.id, {
        action: name, version: item.version, message, proposalRevision: proposal?.revision,
      });
      onUpdate(request);
      setAction('');
      setMessage('');
    } catch (cause) { setError(failure(cause)); }
    finally { setBusy(false); }
  }

  const decisionForm = useRef<HTMLFormElement>(null);
  const opener = useRef('');
  useEffect(() => {
    if (action) decisionForm.current?.querySelector<HTMLElement>('textarea, button')?.focus();
  }, [action]);

  function startDecision(name: string, trigger: HTMLElement) {
    opener.current = trigger.id;
    setMessage('');
    setError('');
    setAction(name);
  }

  function cancelDecision() {
    setAction('');
    setMessage('');
    setError('');
    // The trigger returns to the page after the form closes.
    const id = opener.current;
    if (id) requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  const decision = canWrite && action && (
    <form ref={decisionForm} className="portal-software-form" onSubmit={event => { event.preventDefault(); void run(action); }}>
      {['reply', 'revise'].includes(action) && <PortalField label={action === 'reply' ? 'Your reply' : 'What should change in the proposal?'} area value={message} onChange={setMessage} maxLength={4000} />}
      {action === 'proceed' && <p>Tell Evolve you want to proceed with version {proposal?.revision}. Evolve will confirm the agreement before work starts.</p>}
      {action === 'withdraw' && <p>Withdraw this request? Evolve will stop reviewing it.</p>}
      {error && <p className="portal-alert error" role="alert">{error}</p>}
      <div className="portal-software-controls">
        <button className="portal-button primary" disabled={busy}>{busy ? 'Saving…' : action === 'proceed' ? 'Confirm intent to proceed' : action === 'withdraw' ? 'Confirm withdrawal' : 'Send to Evolve'}</button>
        <button type="button" className="portal-button secondary" onClick={cancelDecision} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
  return <div className="portal-view portal-software-view">
    <button className="portal-back" type="button" onClick={() => navigate('/portal/requests')}><ArrowLeft size={16} aria-hidden="true" /> Project requests</button>
    <h1>{title}</h1>
    <p className="portal-software-muted">{item.organizationName} · {item.reference}</p>
    <section className="portal-software-next" aria-label="Current status">
      <span>{item.statusLabel}</span><h2>{nextActions[item.status]}</h2>
      {item.owner && <p>With {item.owner}</p>}
      {item.projectId && item.orgId && <button className="portal-button primary" type="button" disabled={busy} onClick={async () => {
        setBusy(true);
        setError('');
        try { await onProject(item.projectId!, item.orgId!); }
        catch (cause) { setError(failure(cause)); }
        finally { setBusy(false); }
      }}>Open project <ArrowRight size={17} aria-hidden="true" /></button>}
    </section>
    {proposal && <section className="portal-software-panel">
      <h2>{proposal.kind} proposal</h2>
      <p className="portal-software-muted">Version {proposal.revision}</p>
      <dl className="portal-software-facts">
        <div><dt>Scope</dt><dd>{proposal.scope}</dd></div>
        {proposal.assumptions && <div><dt>Assumptions and scope boundaries</dt><dd>{proposal.assumptions}</dd></div>}
        <div><dt>Estimated timing</dt><dd>{proposal.timing}</dd></div><div><dt>Terms</dt><dd>{proposal.terms}</dd></div>
      </dl>
      {item.proposals.length > 1 && <details><summary>Previous proposal versions</summary>
        {item.proposals.slice(1).map(previous => <dl key={previous.revision} className="portal-software-facts">
          <div><dt>{previous.kind} · Version {previous.revision}</dt><dd>{previous.scope}</dd></div>
          {previous.assumptions && <div><dt>Assumptions and scope boundaries</dt><dd>{previous.assumptions}</dd></div>}
          <div><dt>Estimated timing</dt><dd>{previous.timing}</dd></div><div><dt>Terms</dt><dd>{previous.terms}</dd></div>
        </dl>)}
      </details>}
      {canWrite && !action && item.status === 'proposal' && <div className="portal-software-controls">
        <button type="button" className="portal-button primary" disabled={busy} id="proposal-proceed" onClick={event => startDecision('proceed', event.currentTarget)}>I’d like to proceed</button>
        <button type="button" className="portal-button secondary" disabled={busy} id="proposal-revise" onClick={event => startDecision('revise', event.currentTarget)}>Ask to revise proposal</button>
      </div>}
      {(action === 'proceed' || action === 'revise') && decision}
    </section>}
    <section className="portal-software-panel">
      <h2>Request history</h2>
      <ul className="portal-software-activity">{item.activity.map(entry => <li key={entry.id}>
        <small>{entry.actor} · {projectDate(entry.createdAt)}{entry.proposalRevision > 0 && ' · Version ' + entry.proposalRevision}</small>
        <p>{entry.message}</p>
      </li>)}</ul>
      {canWrite && !action && <button className={item.status === 'needs_input' ? 'portal-button primary' : 'portal-button secondary'} type="button" id="request-reply" onClick={event => startDecision('reply', event.currentTarget)}>Reply to Evolve</button>}
      {action === 'reply' && decision}
    </section>
    {!action && error && <p className="portal-alert error" role="alert">{error}</p>}
    <details className="portal-software-panel"><summary>Original brief</summary><BriefOverview brief={item.brief} /></details>
    {canWrite && !action && <button type="button" className="portal-text-button" id="request-withdraw" onClick={event => startDecision('withdraw', event.currentTarget)}>Withdraw request</button>}
    {action === 'withdraw' && decision}
  </div>;
}

export function OpenSoftwareRequest(props: {
  id: string; api: PortalApi; navigate: Navigate; organizations: Organization[]; contact: Contact;
  onProject: (projectId: string, orgId: string) => Promise<void>;
}) {
  const { data, error, reload } = useSoftwareData<{ request: SoftwareRequest }>(props.api, path + '/' + props.id);
  const [updated, setUpdated] = useState<SoftwareRequest>();
  if (error || !data) return <div className="portal-view portal-software-view"><LoadingRequest error={error} reload={reload} /></div>;
  const item = updated || data.request;
  return item.status === 'draft' ? <SoftwareBriefForm {...props} draft={item} reload={reload} />
    : <SoftwareRequestDetail {...props} item={item} onUpdate={setUpdated} />;
}
