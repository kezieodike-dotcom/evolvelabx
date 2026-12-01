import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { createPortalRequestId, PortalField } from './PortalForm';
import './portal-feature-request.css';

const featureRoot = '/portal/features';
const steps = [
  { path: 'project', title: 'Choose a project' },
  { path: 'idea', title: 'Describe the feature' },
  { path: 'audience', title: 'Who is it for?' },
  { path: 'review', title: 'Review your request' },
] as const;
type Step = (typeof steps)[number]['path'];
type Navigate = (route: string, replace?: boolean) => void;
type RequestProject = { id: string; name: string };
type Draft = {
  projectId: string;
  title: string;
  description: string;
  area: string;
  users: string;
  impact: string;
  targetDate: string;
  requestId: string;
};

export function isFeatureRequestStep(value?: string): value is Step {
  return steps.some(step => step.path === value);
}

function withProject(path: string, projectId?: string) {
  return projectId ? path + '?project=' + encodeURIComponent(projectId) : path;
}

function stepUrl(step: Step, projectId?: string) {
  return withProject(featureRoot + '/new/' + step, projectId);
}

export function FeatureRequestEntry({ projectId, canStart, navigate }: {
  projectId?: string;
  canStart: boolean;
  navigate: Navigate;
}) {
  return <div className="portal-view portal-feature-flow">
    <div className="portal-feature-entry">
      <button className="portal-feature-choice" type="button" onClick={() => navigate(withProject(featureRoot + '/history', projectId))}>
        <span className="portal-feature-choice-art"><img src="/brand/portal-actions/feature-history.svg" alt="" width="120" height="64" /></span>
        <span className="portal-feature-choice-label">Previous requests <ArrowRight size={17} aria-hidden="true" /></span>
      </button>
      <button className="portal-feature-choice portal-feature-choice-primary" type="button" disabled={!canStart}
        onClick={() => navigate(stepUrl('project', projectId))}>
        <span className="portal-feature-choice-art"><img src="/brand/portal-actions/feature.svg" alt="" width="120" height="64" /></span>
        <span className="portal-feature-choice-label">Start a new request <ArrowRight size={17} aria-hidden="true" /></span>
      </button>
    </div>
    {!canStart && <p className="portal-feature-flow-note">A project is required to start a request.</p>}
  </div>;
}

function readDraft(key: string, initialProject: string): Draft {
  const draft: Draft = {
    projectId: initialProject, title: '', description: '', area: '', users: '', impact: '', targetDate: '', requestId: createPortalRequestId(),
  };
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || 'null');
    for (const field of Object.keys(draft) as Array<keyof Draft>) {
      if (typeof saved?.[field] === 'string') draft[field] = saved[field];
    }
  } catch { /* The form is still usable when session storage is unavailable. */ }
  return draft;
}

export function FeatureRequestWizard({ requestedStep, projectId, projects, draftKey, submitRequest, navigate }: {
  requestedStep: Step;
  projectId?: string;
  projects: RequestProject[];
  draftKey: string;
  submitRequest: (fields: Record<string, unknown>) => Promise<{ feature?: { id?: string } }>;
  navigate: Navigate;
}) {
  const [draft, setDraft] = useState(() => readDraft(draftKey, projectId || (projects.length === 1 ? projects[0].id : '')));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const project = projects.find(item => item.id === draft.projectId);
  const complete = [Boolean(project), Boolean(draft.title.trim() && draft.description.trim()), Boolean(draft.users.trim())];
  const incomplete = complete.indexOf(false);
  const furthest = incomplete === -1 ? steps.length - 1 : incomplete;
  const stepIndex = Math.min(steps.findIndex(step => step.path === requestedStep), furthest);
  const step = steps[stepIndex];
  const isReview = step.path === 'review';
  const entryUrl = withProject(featureRoot + '/new', projectId);

  useEffect(() => {
    try { sessionStorage.setItem(draftKey, JSON.stringify(draft)); }
    catch { /* Back and Continue still work in memory. */ }
  }, [draft, draftKey]);

  useEffect(() => {
    if (projects.length && requestedStep !== step.path) navigate(stepUrl(step.path, projectId), true);
  }, [requestedStep, step.path, projectId, projects.length, navigate]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [step.path]);

  function update(field: keyof Draft, value: string) {
    setDraft(current => ({ ...current, [field]: value }));
    if (error) setError('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError('');
    if (!isReview) {
      if (!complete[stepIndex]) {
        setError(['Choose the project for this request.', 'Enter a feature title and explain why it would help.', 'Tell us who would use the feature.'][stepIndex]);
        return;
      }
      navigate(stepUrl(steps[stepIndex + 1].path, projectId));
      return;
    }

    setSubmitting(true);
    try {
      const area = draft.area.trim();
      const result = await submitRequest({
        projectId: draft.projectId,
        title: draft.title.trim(),
        description: area ? 'Feature area: ' + area + '\n\n' + draft.description.trim() : draft.description.trim(),
        users: draft.users.trim(),
        impact: draft.impact.trim(),
        targetDate: draft.targetDate || undefined,
        requestId: draft.requestId,
      });
      try { sessionStorage.removeItem(draftKey); } catch { /* No stored draft to clear. */ }
      navigate(result.feature?.id ? featureRoot + '/' + result.feature.id : featureRoot + '/history', true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The request could not be sent. Try again.');
    } finally { setSubmitting(false); }
  }

  if (!projects.length) return <div className="portal-view portal-feature-flow">
    <h1 className="portal-feature-step-title">A project is required</h1>
    <button type="button" className="portal-back" onClick={() => navigate(entryUrl)}><ArrowLeft size={16} aria-hidden="true" /> Feature requests</button>
  </div>;

  const backUrl = stepIndex ? stepUrl(steps[stepIndex - 1].path, projectId) : entryUrl;
  function back() {
    const previous = window.history.state?.portalFrom;
    if (previous === backUrl || (stepIndex === 0 && previous === featureRoot)) window.history.back();
    else navigate(backUrl, true);
  }
  const reviewFields = [
    ['Project', project?.name], ['Proposed feature', draft.title], ['Why it would help', draft.description],
    ['Feature area', draft.area], ['Who would use it', draft.users], ['Business impact', draft.impact],
    ['Target date', draft.targetDate && new Date(draft.targetDate + 'T00:00:00Z').toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })],
  ];

  return <div className="portal-view portal-feature-flow portal-feature-wizard">
    <div className="portal-feature-step-toolbar">
      <button className="portal-back" type="button" disabled={submitting} onClick={back}>
        <ArrowLeft size={16} aria-hidden="true" /> Back
      </button>
      <span>Step {stepIndex + 1} of {steps.length}</span>
    </div>
    <div className="portal-feature-progress" aria-hidden="true">
      {steps.map((item, index) => <span key={item.path} data-reached={index <= stepIndex} />)}
    </div>
    <h1 className="portal-feature-step-title" ref={heading} tabIndex={-1}>{step.title}</h1>
    <form className="portal-feature-step-form" onSubmit={submit}>
      {step.path === 'project' && <label className="portal-field">
        <span>Project</span>
        <select required aria-label="Project" value={project?.id || ''} onChange={event => update('projectId', event.target.value)}>
          <option value="">Select a project</option>
          {projects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>}
      {step.path === 'idea' && <>
        <PortalField label="What should we add?" value={draft.title} onChange={value => update('title', value)} maxLength={200} placeholder="e.g. Add a weekly stock report" />
        <PortalField label="Why would this help?" value={draft.description} onChange={value => update('description', value)} maxLength={3800} area />
        <PortalField label="Feature area" value={draft.area} onChange={value => update('area', value)} maxLength={160} placeholder="e.g. Reporting" optional />
      </>}
      {step.path === 'audience' && <>
        <PortalField label="Who would use it?" value={draft.users} onChange={value => update('users', value)} maxLength={500} placeholder="e.g. Operations managers" />
        <PortalField label="Business impact" value={draft.impact} onChange={value => update('impact', value)} maxLength={1000} optional />
        <PortalField label="Target date" value={draft.targetDate} onChange={value => update('targetDate', value)} type="date" optional />
      </>}
      {isReview && <dl className="portal-feature-review">
        {reviewFields.filter(([, entry]) => entry?.trim()).map(([label, entry]) => <div key={label}><dt>{label}</dt><dd>{entry}</dd></div>)}
      </dl>}
      {error && <p className="portal-alert error" role="alert">{error}</p>}
      <button className="portal-button primary portal-feature-continue" disabled={submitting}>
        {submitting ? 'Sending…' : isReview ? 'Send feature request' : 'Continue'} <ArrowRight size={17} aria-hidden="true" />
      </button>
    </form>
  </div>;
}
