import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CircleAlert, CircleCheck, Clock, Inbox, Mail, PenLine, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { errorMessage, type StaffRequest } from './staffApi';
import type { StaffLead } from './adminData';
import { StaffPageStats } from './StaffPageStats';

type Status = 'draft' | 'pending' | 'handedOff' | 'failed';
type Message = {
  id: string; leadId: string | null; recipient: string; subject: string; body: string;
  status: Status; version: number; actor: string; updatedAt: string;
};
type Mailbox = { deliveryEnabled: boolean; messages: Omit<Message,'body'>[] };
const statuses: Record<Status,string> = { draft: 'Draft', pending: 'Queued', handedOff: 'Accepted by provider', failed: 'Failed' };
const folders = [
  { key: 'all', label: 'All messages', icon: Inbox, tone: 'blue' },
  { key: 'draft', label: 'Drafts', icon: PenLine, tone: 'butter' },
  { key: 'pending', label: 'Queued', icon: Clock, tone: 'lavender' },
  { key: 'handedOff', label: 'Accepted', icon: CircleCheck, tone: 'mint' },
  { key: 'failed', label: 'Failed', icon: CircleAlert, tone: 'peach' },
] as const;
type Folder = typeof folders[number]['key'];

function newMessage(lead?: StaffLead | null): Message {
  const time = lead?.date && [lead.date,lead.time,'(' + lead.timezone + ')'].join(' ');
  let body = lead ? 'Hello ' + lead.name + ',\n\n' : '';
  if (time && lead?.bookingStatus === 'confirmed') body += 'Your consultation is confirmed for ' + time + '.';
  if (time && lead?.bookingStatus === 'declined') body += 'We are unable to meet at ' + time + '. Could we agree another time?';
  return { id:crypto.randomUUID(), leadId:lead?.id || null, recipient:lead?.email || '', subject:lead ? 'Evolvelabx · ' + lead.id : '',
    body, status:'draft', version:0, actor:'', updatedAt:'' };
}

export function AdminEmail({ request, lead, onDirty, onEnquiry }: {
  request: StaffRequest; lead: StaffLead | null; onDirty: (value: boolean) => void; onEnquiry: (id: string) => void;
}) {
  const [box,setBox] = useState<Mailbox | null>(null);
  const [message,setMessage] = useState<Message | null>(() => lead ? newMessage(lead) : null);
  const [dirty,setDirty] = useState(false);
  const [folder,setFolder] = useState<Folder>('all');
  const [search,setSearch] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [revision,setRevision] = useState(0);
  const reload = useCallback(() => setRevision(value => value+1),[]);
  useEffect(() => {
    const controller = new AbortController();
    request<Mailbox>('email',{signal:controller.signal}).then(data => {
      if (!controller.signal.aborted) setBox(data);
    }).catch(cause => { if (!controller.signal.aborted) setError(errorMessage(cause)); });
    return () => controller.abort();
  },[request,revision]);
  useEffect(() => {
    if (!box?.messages.some(item => item.status === 'pending')) return;
    const timer = window.setTimeout(reload,15000);
    return () => window.clearTimeout(timer);
  },[box,reload]);
  useEffect(() => {
    onDirty(dirty || busy);
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); }
    if (dirty) window.addEventListener('beforeunload',warn);
    return () => { onDirty(false); window.removeEventListener('beforeunload',warn); };
  },[dirty,busy,onDirty]);
  async function open(id: string) {
    setError(''); setNotice(''); setBusy(true);
    try { setMessage(await request<Message>('email/' + id)); setDirty(false); }
    catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); }
  }
  function edit(key: 'recipient'|'subject'|'body', value: string) {
    if (!message) return;
    setMessage({...message,[key]:value}); setDirty(true); setNotice('');
  }
  async function submit(action: 'save'|'send'|'retry') {
    if (!message || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const version = action === 'retry' ? box?.messages.find(row => row.id === message.id)?.version ?? message.version : message.version;
      const saved = await request<Message>('email/' + message.id,{body:{...message, version, action}});
      setDirty(false); setMessage(saved); reload();
      setNotice(action === 'save' ? 'Draft saved.' : 'Email queued for delivery.');
    } catch (cause) { setError(errorMessage(cause)); } finally { setBusy(false); }
  }
  const summary = box?.messages.find(row => row.id === message?.id);
  const status = message?.status === 'pending' && summary && summary.version > message.version ? summary.status : message?.status;
  const current = status === 'draft';
  const messages = box?.messages || [];
  const rows = messages.filter(row => (folder === 'all' || row.status === folder) &&
    (row.subject + ' ' + row.recipient).toLowerCase().includes(search.trim().toLowerCase()));
  return <section className="staff-mail">
    <div className="staff-page-heading"><div><h1 id="staff-email-heading" tabIndex={-1}>Email</h1><p>Outgoing staff correspondence</p></div>
      {!message && <Button type="button" disabled={busy} onClick={() => {setMessage(newMessage());setNotice('');setError('');}}><Plus size={16}/>Compose</Button>}</div>
    {!message && <StaffPageStats label="Email stats and filters" busy={!box && !error}
      stats={folders.map(({ key, ...metric }) => ({
        ...metric, value: box ? messages.filter(row => key === 'all' || row.status === key).length : null,
        selected: folder === key, disabled: !box || busy, controls: 'staff-email-list',
        onClick: () => setFolder(key),
      }))}
    />}
    {error && <p role="alert" className="staff-feedback staff-feedback-error">{error} <button type="button" onClick={() => {
      if (message?.version && !busy && (!dirty || window.confirm('Discard edits and reopen the saved email?'))) void open(message.id);
      setError(''); reload();
    }}>Reload</button></p>}
    {notice && <p role="status" className="staff-feedback">{notice}</p>}
    {!box && !error && <p role="status">Loading email…</p>}
    {message ? <>
      <button className="staff-card-link" type="button" disabled={busy} onClick={() => {
        if (dirty && !window.confirm('Discard unsaved email changes?')) return;
        setMessage(null); setFolder('all'); setDirty(false); setNotice(''); setError(''); reload();
      }}><ArrowLeft size={15}/> All messages</button>
      <form className="staff-card staff-mail-compose" onSubmit={e => { e.preventDefault(); void submit('send'); }}>
        <div className="staff-card-heading"><h2>{current ? 'Compose email' : message.subject}</h2><span className="staff-status">{status && statuses[status]}</span></div>
        <fieldset disabled={busy}>
          <label className="field">To<input type="email" required maxLength={254} readOnly={!current || !!message.leadId} value={message.recipient} onChange={e => edit('recipient',e.target.value)}/></label>
          <label className="field">Subject<input required maxLength={200} readOnly={!current} value={message.subject} onChange={e => edit('subject',e.target.value)}/></label>
          <label className="field">Message<textarea required maxLength={12000} rows={7} readOnly={!current} value={message.body} onChange={e => edit('body',e.target.value)}/></label>
          {current && <div className="staff-editor-actions">
            <Button type="button" variant={box?.deliveryEnabled ? 'outline' : 'default'} onClick={() => void submit('save')} disabled={!dirty && !!message.version}>Save draft</Button>
            {box?.deliveryEnabled ? <Button type="submit">Send email</Button> : <a className="staff-card-link" href={'mailto:' + encodeURIComponent(message.recipient) +
              '?subject=' + encodeURIComponent(message.subject) + '&body=' + encodeURIComponent(message.body)}>Open in email app ↗</a>}
          </div>}
          {status === 'failed' && box?.deliveryEnabled && <Button type="button" onClick={() => void submit('retry')}>Retry delivery</Button>}
        </fieldset>
        {current && box && !box.deliveryEnabled && <p className="staff-muted">Direct sending requires the email delivery adapter. You can save drafts here or send from your email app.</p>}
        {message.leadId && <button className="staff-card-link" type="button" disabled={busy} onClick={() => onEnquiry(message.leadId!)}>Open enquiry {message.leadId}</button>}
      </form></> : box && <div className="staff-card staff-mail-list" id="staff-email-list">
        <div className="staff-mail-tools"><label className="staff-search"><Search size={16}/><input aria-label="Search email" type="search" placeholder="Search recipient or subject" value={search} onChange={e => setSearch(e.target.value)}/></label>
          <button type="button" className="staff-card-link" onClick={reload}>Refresh</button></div>
        {rows.length ? rows.map(row => <button className="staff-queue-row" key={row.id} disabled={busy} onClick={() => void open(row.id)}>
          <span><strong>{row.subject || 'Untitled draft'}</strong><small>{row.recipient || 'No recipient'} · {new Date(row.updatedAt).toLocaleDateString()}</small></span><span className="staff-status">{statuses[row.status]}</span>
        </button>) : <div className="staff-mail-empty"><Mail size={23}/><h2>{search || folder !== 'all' ? 'No matching messages' : 'No emails yet'}</h2>
          {!search && folder === 'all' && <p>Compose a message or reply from an enquiry.</p>}</div>}
      </div>}
  </section>;
}
