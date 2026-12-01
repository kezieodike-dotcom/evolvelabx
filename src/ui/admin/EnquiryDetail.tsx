import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { enquiryStatuses, statusLabels, type StaffLead } from './adminData';
import { errorMessage, type StaffRequest } from './staffApi';
import { useStaffCollection } from './useStaffCollection';
import type { ClientTarget } from './AdminPortal';

export function EnquiryDetail({ lead, request, onUpdate, onClient, onCompose }: {
  onCompose: (lead: StaffLead) => void; lead: StaffLead; request: StaffRequest; onUpdate: (lead: StaffLead) => void; onClient: (target: ClientTarget) => void;
}) {
  const history = useStaffCollection<{ id: number; actor: string; detail: string; created_at: string }>(request, 'leads/' + encodeURIComponent(lead.id) + '/history');
  const [orgs, setOrgs] = useState<{ id: string; name: string }[]>([]);
  const [org, setOrg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [convert, setConvert] = useState(false);
  const [orgsReady, setOrgsReady] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!convert) return;
    const controller = new AbortController();
    setOrgsReady(false);
    request<{ organizations: typeof orgs }>('portal/organizations', { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) { setOrgs(result.organizations); setOrgsReady(true); }
    }).catch(cause => { if (!controller.signal.aborted) setError(errorMessage(cause)); });
    return () => controller.abort();
  }, [convert,request,attempt]);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setBusy(true); setError('');
    try {
      const result = await request<{ lead: StaffLead }>('leads/' + lead.id, { body: {
        ...fields, contactLogged: fields.contactLogged === 'on', version: lead.version,
      } });
      onUpdate(result.lead); form.reset(); history.reload();
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }
  async function handoff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError('');
    try {
      const result = await request<{ orgId: string; projectId: string }>('portal/actions', { body: { ...fields, action: 'convert_enquiry', leadId: lead.id } });
      onUpdate({ ...lead, ...result, status: 'closed', version: lead.version + 1 });
      onClient({ orgId: result.orgId, id: result.projectId, section: 'projects' });
    } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); }
  }
  const meeting = lead.date ? lead.date + ' at ' + lead.time + ' (' + lead.timezone + ')' : '';
  const subject = encodeURIComponent('Evolvelabx · ' + lead.id);
  const email = 'mailto:' + encodeURIComponent(lead.email) + '?subject=' + subject +
    (meeting && ['confirmed','declined'].includes(lead.bookingStatus || '') ? '&body=' + encodeURIComponent('Hello ' + lead.name + ',\n\n' + (lead.bookingStatus === 'confirmed' ? 'Your consultation is confirmed for ' + meeting + '.' : 'We are unable to meet at the requested time of ' + meeting + '. Could we agree another time?')) : '');
  return <div className="staff-enquiry-detail">
    <p className="staff-client-message">{lead.message}</p>
    <p>{lead.name} · <a className="staff-card-link" href={email}>{lead.email}</a></p>
    <p className="staff-muted">{[lead.country,lead.interest,lead.project,lead.budget,lead.source,lead.campaign,lead.referralOrganizationId].filter(Boolean).join(' · ')}</p>
    {meeting && <p><strong>Requested meeting</strong> {meeting} · {lead.bookingStatus}</p>}
    {meeting && <p className="staff-muted">Save the decision, then use Compose customer email to send it.</p>}
    <form onSubmit={save} key={lead.version}>
      <fieldset disabled={busy} className="staff-detail-fields">
        <label className="field">Owner<input required name="owner" maxLength={200} defaultValue={lead.owner}/></label>
        <label className="field">Stage<select aria-label="Stage" name="status" defaultValue={lead.status}>{enquiryStatuses.map(s => <option value={s} key={s}>{statusLabels[s]}</option>)}</select></label>
        <label className="field">Next follow-up<input type="date" name="followUp" defaultValue={lead.followUp || ''}/></label>
        {meeting && <label className="field">Meeting decision<select name="bookingStatus" defaultValue={lead.bookingStatus}>
          <option value="requested">Awaiting confirmation</option><option value="confirmed">Confirmed</option><option value="declined">Declined</option>
        </select></label>}
        <label className="field staff-wide">Conversation or internal note<textarea name="note" maxLength={3000} rows={2}/></label>
        <label className="staff-wide"><input type="checkbox" name="contactLogged"/> I replied to the customer</label>
        <div className="staff-editor-actions staff-wide"><Button type="submit">Save follow-up</Button>
          <button type="button" className="staff-card-link" onClick={() => onCompose(lead)}>Compose customer email</button></div>
      </fieldset>
    </form>
    {error && <p role="alert" className="staff-feedback staff-feedback-error">{error}</p>}
    <h3>Conversation history</h3>
    {history.loading ? <p role="status">Loading history…</p> : history.error ? <button className="staff-card-link" onClick={history.reload}>Retry history</button> :
      <ul className="staff-history-list">{history.items.map(item => <li key={item.id}><div><strong>{item.detail}</strong><small>{item.actor} · {new Date(item.created_at).toLocaleString()}</small></div></li>)}
        <li><div>Website enquiry received<small>{new Date(lead.created_at).toLocaleString()}</small></div></li></ul>}
    {lead.orgId && lead.projectId ? <Button onClick={() => onClient({ orgId: lead.orgId!, id: lead.projectId!, section: 'projects' })}>Open client project</Button> :
      lead.status === 'qualified' && <><Button variant="outline" onClick={() => setConvert(!convert)}>{convert ? 'Cancel handoff' : 'Create client project'}</Button>
        {convert && <form onSubmit={handoff}><fieldset className="staff-detail-fields" disabled={busy || !orgsReady}>
          <label className="field">Client organisation<select name="orgId" value={org} onChange={e => setOrg(e.target.value)}>
            <option value="">Create an organisation</option>{orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
          {!org && <label className="field">Organisation name<input required name="organizationName" defaultValue={lead.company || lead.name}/></label>}
          <label className="field">Project name<input required name="name" defaultValue={lead.project || (lead.company || lead.name) + ' project'}/></label>
          <label className="field staff-wide">Client-visible brief<textarea name="summary" defaultValue={lead.message}/></label>
          <Button type="submit">Create private project</Button></fieldset>
          {!orgsReady && error && <button type="button" onClick={() => setAttempt(x => x+1)}>Retry organisations</button>}
        </form>}</>}
  </div>;
}
