import { reportDayStart } from '../../../shared/report-days.mjs';
import { lazy, Suspense, useState } from 'react';
import { ChartNoAxesCombined, ClipboardList, Inbox, Timer } from 'lucide-react';
import { StaffPageStats } from './StaffPageStats';
import { Button } from '@/components/ui/button';
import type { StaffRequest } from './staffApi';
import type { StaffLead, StaffContent } from './adminData';
import { useStaffCollection, type StaffCollection } from './useStaffCollection';

const ActivityChart = lazy(() => import('./AdminActivityChart'));

function recentActivity(content: StaffContent[], enquiries: StaffLead[]) {
  const today = new Date();
  const day = 86400000;
  const monday = Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate() - (today.getUTCDay() + 6) % 7);
  const start = monday - 49 * day;
  const format = new Intl.DateTimeFormat('en-NG',{ day:'numeric',month:'short',timeZone:'UTC' });
  const weeks = Array.from({length:8},(_,i) => ({ week:format.format(start+i*7*day),content:0,enquiries:0 }));
  function count(series: 'content' | 'enquiries', date?: string) {
    const week = date && weeks[Math.floor((Date.parse(date)-start)/(7*day))];
    if (week) week[series]++;
  }
  content.forEach(item => count('content',item.updated_at));
  enquiries.forEach(item => count('enquiries',item.created_at));
  return weeks;
}

type AnalyticsRow = { name: string; path: string; count: number };
const eventMetrics = [
  { event: 'page_view', label: 'Page views', icon: ChartNoAxesCombined, tone: 'blue' },
  { event: 'consultation_open', label: 'Forms opened', icon: ClipboardList, tone: 'lavender' },
  { event: 'lead_submitted', label: 'Enquiries submitted', icon: Inbox, tone: 'mint' },
] as const;

export function AdminAnalytics({ request, enquiries, content, initialPeriod }: { initialPeriod: string; content: StaffCollection<StaffContent>; request: StaffRequest; enquiries: StaffCollection<StaffLead> }) {
  const [eventType,setEventType] = useState<typeof eventMetrics[number]['event']>('page_view');
  const [period,setPeriod] = useState(initialPeriod);
  const since = period === 'all' ? '' : new Date(reportDayStart(Number(period))).toISOString();
  const leads = enquiries.items.filter(lead => lead.created_at >= since);
  const { items, loading, error, reload } = useStaffCollection<AnalyticsRow>(request, period === 'all' ? 'events' : 'events?days=' + period);
  const selectedEvent = eventMetrics.find(metric => metric.event === eventType) || eventMetrics[0];
  const eventRows = items.filter(row => row.name === eventType).sort((left, right) => right.count - left.count);
  const replyHours = leads.filter(l => l.firstReply).map(l => (Date.parse(l.firstReply!) - Date.parse(l.created_at)) / 3600000).sort((a,b) => a-b);
  const middle = Math.floor(replyHours.length / 2);
  const median = replyHours.length % 2 ? replyHours[middle] : (replyHours[middle-1] + replyHours[middle]) / 2;
  const breakdown = ['Service','Source','Project or app'].map(label => {
    const counts = new Map<string,{ enquiries: number; confirmed: number; projects: number }>();
    for (const lead of leads) {
      const key = label === 'Service' ? lead.interest : label === 'Source' ? lead.source || 'Direct' : lead.project || (/^\/apps(?:[/?#]|$)/.test(lead.source) ? lead.source : '');
      if (!key) continue;
      const count = counts.get(key) || {enquiries:0,confirmed:0,projects:0};
      count.enquiries++; if (lead.bookingStatus === 'confirmed') count.confirmed++; if (lead.projectId) count.projects++;
      counts.set(key,count);
    }
    return { label, rows:[...counts].sort((a,b) => b[1].enquiries - a[1].enquiries) };
  });
  return <section aria-labelledby="staff-analytics-heading">
    <div className="staff-page-heading"><div>
      <h1 id="staff-analytics-heading" tabIndex={-1}>Analytics</h1>
      <p>Website activity and outcomes for enquiries received in this period.</p>
    </div><label className="field staff-period">Reporting period<select value={period} onChange={e => setPeriod(e.target.value)}>
      <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="all">All time</option>
    </select></label></div>
    <StaffPageStats label="Analytics stats" busy={loading || enquiries.loading}
      stats={[
        ...eventMetrics.map(({ event, ...metric }) => ({
          ...metric, value: loading || error ? null : items.reduce((total, row) => row.name === event ? total + row.count : total, 0),
          detail: 'Opt-in analytics', selected: event === eventType, controls: 'staff-analytics-paths',
          disabled: loading || Boolean(error), onClick: () => setEventType(event),
        })),
        { label: 'First logged reply', icon: Timer, tone: 'butter',
          value: !enquiries.loading && !enquiries.error && replyHours.length ? median.toFixed(1) + ' h' : null,
          detail: enquiries.error ? 'Data unavailable' : enquiries.loading ? undefined : `Median across ${replyHours.length} recorded replies`,
        },
      ]}
    />
    <section id="staff-analytics-paths" className="staff-card" aria-labelledby="staff-analytics-pages">
      <h2 id="staff-analytics-pages">{selectedEvent.label} by path</h2>
      {loading ? <p className="staff-muted" role="status">Loading analytics…</p> : error ? <>
        <p role="alert" className="staff-feedback staff-feedback-error">{error}</p>
        <Button type="button" variant="outline" onClick={reload}>Try again</Button>
      </> : eventRows.length ? <table className="staff-analytics-table"><thead><tr><th scope="col">Page</th><th scope="col">Count</th></tr></thead>
        <tbody>{eventRows.map(row => <tr key={row.path}><th scope="row">{row.path || 'Unknown'}</th><td>{row.count.toLocaleString()}</td></tr>)}</tbody>
      </table> : <p className="staff-muted">No {selectedEvent.label.toLowerCase()} recorded for this period.</p>}
    </section>
    {enquiries.error ? <p role="alert">{enquiries.error} <button onClick={enquiries.reload}>Retry enquiries</button></p> : enquiries.loading ? <p role="status">Loading outcomes…</p> :
      <>{breakdown.map(({label,rows}) => <section className="staff-card staff-directory-pages" key={label}><h2>Enquiries by {label.toLowerCase()}</h2>
          {rows.length ? <table className="staff-analytics-table"><thead><tr>{[label,'Enquiries','Meetings confirmed','Projects won'].map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{rows.map(([key,count]) => <tr key={key}><th scope="row">{key}</th><td>{count.enquiries}</td><td>{count.confirmed}</td><td>{count.projects}</td></tr>)}</tbody></table> : <p>No enquiries recorded for this breakdown.</p>}</section>)}</>}
    {!content.loading && !content.error && !enquiries.loading && !enquiries.error && <section className="staff-card staff-directory-pages">
      <h2>Weekly workspace activity</h2><p>Enquiries received and content last updated over eight weeks.</p>
      <Suspense fallback={<p>Loading chart…</p>}><ActivityChart weeks={recentActivity(content.items,enquiries.items)} showContent showEnquiries/></Suspense>
      <div className="staff-chart-legend"><span><i/>Content last updated</span><span className="staff-chart-legend-secondary"><i/>Enquiries received</span></div>
    </section>}
  </section>;
}
