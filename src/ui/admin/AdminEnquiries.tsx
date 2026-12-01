import { useEffect, useState } from 'react';
import { CheckCircle2, Inbox, MailPlus, Search, Timer } from 'lucide-react';
import { enquiryStatuses, statusLabels, type StaffLead } from './adminData';
import type { StaffRequest } from './staffApi';
import type { StaffCollection } from './useStaffCollection';
import type { ClientTarget } from './AdminPortal';
import { StaffPageStats } from './StaffPageStats';
import { EnquiryDetail } from './EnquiryDetail';
import { AdminSoftwareRequests } from './AdminSoftwareRequests';
import { useSoftwareOnboardingAvailable } from '../SoftwareProjectEntry';

const enquiryMetrics = [
  { stage: '', label: 'All enquiries', icon: Inbox, tone: 'blue' },
  { stage: 'new', label: 'New', icon: MailPlus, tone: 'mint' },
  { stage: 'open', label: 'Open', icon: Timer, tone: 'butter' },
  { stage: 'closed', label: 'Closed', icon: CheckCircle2, tone: 'lavender' },
] as const;

function matchesStage(lead: StaffLead, stage: string) {
  return !stage || (stage === 'open' ? lead.status !== 'closed' : lead.status === stage);
}

export function AdminEnquiries({ collection, request, target, onClient, onCompose, initialStage }: {
  initialStage: string; onCompose: (lead: StaffLead) => void; collection: StaffCollection<StaffLead>; request: StaffRequest; target: { id: string } | null; onClient: (target: ClientTarget) => void;
}) {
  const [query,setQuery] = useState('');
  const [stage,setStage] = useState(initialStage);
  const [open,setOpen] = useState(target?.id || '');
  const [notice,setNotice] = useState('');
  const [view, setView] = useState<'general' | 'software'>('general');
  const softwareAvailable = useSoftwareOnboardingAvailable();
  useEffect(() => {
    if (target) { setView('general'); setQuery(''); setStage(''); setOpen(target.id); }
  }, [target]);
  useEffect(() => {
    if (target && !collection.loading) document.getElementById('enquiry-' + target.id)?.scrollIntoView({ block:'nearest' });
  }, [target,collection.loading]);
  const visible = collection.items.filter(l => matchesStage(l, stage) &&
    [l.name,l.company,l.email,l.project,l.owner,l.id].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <section><div className="staff-page-heading"><h1 id="staff-enquiries-heading" tabIndex={-1}>Enquiries</h1>
    {view === 'general' && <button className="staff-card-link" onClick={collection.reload}>Reload inbox</button>}</div>
    {softwareAvailable && <nav className="staff-enquiry-views" aria-label="Enquiry queues">
      <button className="button subtle small" type="button" aria-pressed={view === 'general'} onClick={() => setView('general')}>General enquiries</button>
      <button className="button subtle small" type="button" aria-pressed={view === 'software'} onClick={() => setView('software')}>Software requests</button>
    </nav>}
    {view === 'software' ? <AdminSoftwareRequests request={request} onClient={onClient} /> : <>
    <StaffPageStats label="Enquiry stats and filters" busy={collection.loading}
      stats={enquiryMetrics.map(({ stage: filter, ...metric }) => ({
        ...metric, value: collection.loading || collection.error ? null : collection.items.filter(lead => matchesStage(lead, filter)).length,
        selected: stage === filter, controls: 'staff-enquiry-list', disabled: collection.loading || Boolean(collection.error),
        onClick: () => setStage(filter),
      }))}
    />
    <div className="staff-enquiry-toolbar"><label className="staff-search"><Search size={16}/>
      <input aria-label="Search enquiries" placeholder="Search people, companies or owners" value={query} onChange={e => setQuery(e.target.value)}/></label>
      <select aria-label="Filter by stage" value={stage} onChange={e => setStage(e.target.value)}><option value="">All stages</option><option value="open">All open enquiries</option>
        {enquiryStatuses.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}</select></div>
    <p role="status">{notice}</p>
    {collection.error ? <p role="alert">{collection.error}</p> : collection.loading ? <p role="status">Loading enquiries…</p> :
      <div className="staff-card staff-queue" id="staff-enquiry-list">{visible.length === 0 && <p>No matching enquiries.</p>}{visible.map(lead =>
        <article key={lead.id} id={'enquiry-' + lead.id}><button type="button" className="staff-queue-row" aria-expanded={open === lead.id}
          onClick={() => {setOpen(open === lead.id ? '' : lead.id);setNotice('');}}>
          <span><strong>{lead.company || lead.name}</strong><small>{lead.intent || lead.interest} · {lead.owner}{lead.followUp && ' · Follow up ' + lead.followUp}</small></span>
          <span className="staff-status" data-status={lead.status}>{statusLabels[lead.status]}</span></button>
          {open === lead.id && <EnquiryDetail onCompose={onCompose} lead={lead} request={request} onClient={onClient} onUpdate={updated => {
            collection.setItems(rows => rows.map(row => row.id === updated.id ? updated : row)); setNotice('Enquiry updated.');
          }}/>}</article>)}</div>}
    </>}
  </section>;
}
