import { StaffPageStats } from './StaffPageStats';
import { reportDayStart } from '../../../shared/report-days.mjs';
import { ChartNoAxesCombined, ChevronRight, FileText, Inbox } from 'lucide-react';
import { useStaffCollection, type StaffCollection } from './useStaffCollection';
import type { StaffContent, StaffLead } from './adminData';
import type { StaffRequest } from './staffApi';
import type { ClientTarget } from './AdminPortal';

export function AdminOverview({ content, enquiries, request, onContent, onEnquiry, onClient, onWebsite, onInbox, onDrafts, onOpenEnquiries, onAnalytics }: {
  content: StaffCollection<StaffContent>; enquiries: StaffCollection<StaffLead> | null; request: StaffRequest;
  onDrafts: () => void; onOpenEnquiries: () => void; onAnalytics: () => void; onWebsite: () => void; onInbox: () => void;
  onContent: (slug: string) => void; onEnquiry: (id: string) => void; onClient: (target: ClientTarget) => void;
}) {
  const tickets = useStaffCollection<{ id: string; title: string; orgId: string; organization: string; owner: string; due: string }>(request, 'due-tickets', !!enquiries);
  const traffic = useStaffCollection<{ day: string; count: number }>(request, 'events?days=7&group=day', !!enquiries);
  const metrics = [
    ...(enquiries ? [
      { label:'Page views', detail:'Last 7 days · opt-in', value:traffic.items.reduce((total,row) => total + row.count,0),
        collection:traffic, icon:ChartNoAxesCombined, tone:'blue' as const, open:onAnalytics },
      { label:'Open enquiries', detail:'Across all owners', value:enquiries.items.filter(row => row.status !== 'closed').length,
        collection:enquiries, icon:Inbox, tone:'mint' as const, open:onOpenEnquiries },
    ] : []),
    { label:'Website drafts', detail:'Awaiting publication', value:content.items.filter(row => (row.status === 'draft' || row.workingDraft)).length,
      collection:content, icon:FileText, tone:'butter' as const, open:onDrafts },
  ];
  const dayKey = new Intl.DateTimeFormat('sv-SE',{timeZone:'Africa/Lagos'});
  const shortDay = new Intl.DateTimeFormat('en-NG',{weekday:'short',timeZone:'Africa/Lagos'});
  const weekStart = reportDayStart(7);
  const visits = Array.from({length:7},(_,index) => {
    const date = new Date(weekStart + index * 86400000);
    const day = dayKey.format(date);
    return { day, label:shortDay.format(date), count:traffic.items.find(item => item.day === day)?.count || 0 };
  });
  const peak = Math.max(1,...visits.map(item => item.count));
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Lagos' }).format(new Date());
  const entries = enquiries?.items.filter(l => l.status !== 'closed') || [];
  const groups = [
    ...(enquiries ? [
      { name: 'Follow-ups due', collection: enquiries, rows: entries.filter(l => l.followUp && l.followUp <= today).sort((a,b) => a.followUp!.localeCompare(b.followUp!)).map(l => ({ id:l.id,title:l.company || l.name,detail:l.owner + ' · ' + l.followUp,open:() => onEnquiry(l.id) })) },
      { name: 'Meetings to confirm', collection: enquiries, rows: entries.filter(l => l.bookingStatus === 'requested').map(l => ({ id:l.id,title:l.company || l.name,detail:[l.owner,l.date,l.time,l.timezone].join(' · '),open:() => onEnquiry(l.id) })) },
      { name: 'New enquiries', collection: enquiries, rows: entries.filter(l => l.status === 'new').map(l => ({ id:l.id,title:l.company || l.name,detail:l.owner + ' · ' + l.interest,open:() => onEnquiry(l.id) })) },
      { name: 'Client replies due', collection: tickets, rows: tickets.items.map(t => ({ id:t.id,title:t.title,detail:t.organization + ' · ' + (t.owner || 'Unassigned') + ' · ' + new Date(t.due).toLocaleString(),open:() => onClient({orgId:t.orgId,id:t.id,section:'support'}) })) },
    ] : []),
    { name: 'Drafts to review', collection: content, rows: content.items.filter(c => (c.status === 'draft' || c.workingDraft)).map(c => ({ id:c.slug,title:c.workingDraft?.title || c.title,detail:c.kind + ' · ' + (c.updated_at ? new Date(c.updated_at).toLocaleDateString() : 'Draft'),open:() => onContent(c.slug) })) },
  ];
  const active = groups.filter(group => group.collection.loading || group.collection.error || group.rows.length);
  return <section><div className="staff-page-heading"><div><h1 id="staff-overview-heading" tabIndex={-1}>Dashboard</h1>
    <p>{new Intl.DateTimeFormat('en-NG',{dateStyle:'full',timeZone:'Africa/Lagos'}).format(new Date())}</p></div>
    <button className="staff-card-link" onClick={() => { content.reload(); enquiries?.reload(); if (enquiries) { tickets.reload(); traffic.reload(); } }}>Refresh</button></div>
    <StaffPageStats label="Dashboard stats" busy={metrics.some(metric => metric.collection.loading)}
      stats={metrics.map(({label,detail,value,collection,icon,tone,open}) => ({
        label, icon, tone, value: collection.loading || collection.error ? null : value,
        detail: collection.error ? 'Data unavailable' : detail, onClick: open,
      }))} />
    {enquiries && <section className="staff-card staff-traffic" aria-labelledby="staff-traffic-title">
      <div className="staff-card-heading"><div><h2 id="staff-traffic-title">Website traffic</h2><small>Daily opt-in page views</small></div>
        <button className="staff-card-link" onClick={onAnalytics}>View analytics <ChevronRight size={15}/></button></div>
      {traffic.loading ? <p role="status">Loading traffic…</p> : traffic.error ? <p role="alert">Website traffic could not be loaded. <button onClick={traffic.reload}>Retry</button></p> :
        <ol className="staff-traffic-bars">{visits.map(row => <li key={row.day} aria-label={row.day + ', ' + row.count + ' page views'}>
          <div className="staff-traffic-track"><span>{row.count}</span><i style={{height:(row.count/peak*74) + '%'}}/></div><small>{row.label}</small>
        </li>)}</ol>}
    </section>}
    <h2 className="staff-report-title">Today’s work</h2>
    <div className="staff-today">{!active.length && <section className="staff-card staff-clear-queue"><h2>You’re up to date</h2>
      <p>{enquiries ? 'No enquiries, client replies or drafts need attention today.' : 'There are no drafts waiting for review.'}</p>
      <div className="staff-editor-actions"><button className="staff-card-link" onClick={onWebsite}>Open Website <ChevronRight size={15}/></button>
        {enquiries && <button className="staff-card-link" onClick={onInbox}>Open enquiries <ChevronRight size={15}/></button>}</div></section>}
      {active.map(group => <section key={group.name} className="staff-card staff-queue">
      <div className="staff-card-heading"><h2>{group.name}</h2>{!group.collection.loading && !group.collection.error && <b>{group.rows.length}</b>}</div>
      {group.collection.loading ? <p role="status">Loading…</p> : group.collection.error ? <p role="alert">{group.collection.error}</p> :
        group.rows.length ? group.rows.map(row => <button type="button" key={row.id} className="staff-queue-row" onClick={row.open}>
          <span><strong>{row.title}</strong><small>{row.detail}</small></span><ChevronRight size={16}/></button>) : <p className="staff-muted">Nothing waiting.</p>}
    </section>)}</div>
  </section>;
}
