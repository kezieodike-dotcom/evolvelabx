import { CalendarDays, ArrowLeft } from 'lucide-react';
import { trainingSessionPath } from '../../shared/training.mjs';
import { programUpdatePath } from '../../shared/programs.mjs';
import { SiteLink } from './SiteLink';
import type { Content } from '../content';

export type ActivityFeed = { content: Content[]; status: 'loading' | 'ready' | 'unavailable' };
type ActivityKind = 'training' | 'program';
type DatedActivity = Content & { activity_date: string };

export function isPublishedActivity(item: Content, kind: ActivityKind): item is DatedActivity {
  return item.kind === kind && item.status === 'published' && !!item.activity_date;
}

const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' });
const displayDate = new Intl.DateTimeFormat('en-NG', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' });

export function ActivitySchedule({ feed, kind, preview = false }: { feed: ActivityFeed; kind: ActivityKind; preview?: boolean }) {
  if (feed.status === 'loading') return <p className="activity-empty" role="status">Loading schedule…</p>;
  if (feed.status === 'unavailable') return <p className="activity-empty" role="status">The schedule is temporarily unavailable.</p>;

  const today = calendar.format();
  const dated = feed.content
    .filter(item => isPublishedActivity(item, kind))
    .sort((a, b) => a.activity_date.localeCompare(b.activity_date) || a.title.localeCompare(b.title));
  const groups = [
    { label: 'Upcoming', entries: dated.filter(item => item.activity_date >= today) },
    { label: 'Previous', entries: dated.filter(item => item.activity_date < today).reverse() },
  ];

  return <div className="activity-schedule">
    {groups.filter(group => group.entries.length > 0).map(({ label, entries }) => <div className="activity-group" key={label}>
      <h3>{label}</h3>
      <ul className="activity-list">
        {(preview ? entries.slice(0, 2) : entries).map(item => <li key={item.slug}>
          <div className="activity-date">
            <CalendarDays size={16} aria-hidden="true" />
            <time dateTime={item.activity_date}>{displayDate.format(new Date(item.activity_date))}</time>
          </div>
          <h4>{item.title}</h4>
          {item.summary && <p>{item.summary}</p>}
          <RegistrationLink item={item} />
          <SiteLink className="text-link" to={kind === 'training' ? trainingSessionPath(item.slug) : programUpdatePath(item.slug)}>
            {kind === 'training' ? 'View session details' : 'View program update'}
          </SiteLink>
        </li>)}
      </ul>
    </div>)}
  </div>;
}

function RegistrationLink({ item }: { item: Content }) {
  if (item.kind !== 'training' || !item.fields?.registration || !item.activity_date || item.activity_date < calendar.format()) return null;
  return <a className="text-link" href={item.fields.registration}>Register for this session</a>;
}

export function ActivityDetail({ item }: { item: Content }) {
  const training = item.kind === 'training';
  return <article className="section container program-update-detail">
    <SiteLink to={training ? '/solutions#training-schedule-title' : '/services#program-updates'} className="text-link"><ArrowLeft size={16} /> {training ? 'Training schedule' : 'Program updates'}</SiteLink>
    <h1>{item.title}</h1>
    {item.activity_date && <time dateTime={item.activity_date}>{new Intl.DateTimeFormat('en-NG', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(item.activity_date))}</time>}
    <p data-page-hero className="program-lead">{item.summary}</p>
    {item.body.split(/\r?\n/).filter(Boolean).map((line, index) => line.startsWith('#') ? <h2 key={index}>{line.replace(/^#+\s*/, '')}</h2> : <p key={index}>{line}</p>)}
    <RegistrationLink item={item} />
  </article>;
}
