import { CalendarDays, ChevronDown } from 'lucide-react';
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
    { label: 'Upcoming', entries: dated.filter(item => item.activity_date >= today), empty: 'No upcoming dates announced.' },
    { label: 'Previous', entries: dated.filter(item => item.activity_date < today).reverse(), empty: 'No previous entries published yet.' },
  ];

  return <div className="activity-schedule">
    {groups.filter(group => !preview || group.entries.length > 0).map(({ label, entries, empty }) => <div className="activity-group" key={label}>
      <h3>{label}</h3>
      {entries.length === 0 ? <p className="activity-empty">{empty}</p> : <ul className="activity-list">
        {(preview ? entries.slice(0, 2) : entries).map(item => <li key={item.slug}>
          <div className="activity-date">
            <CalendarDays size={16} aria-hidden="true" />
            <time dateTime={item.activity_date}>{displayDate.format(new Date(item.activity_date))}</time>
          </div>
          <h4>{item.title}</h4>
          {item.summary && <p>{item.summary}</p>}
          {item.fields?.registration && kind === 'training' && item.activity_date >= today && <a className="text-link" href={item.fields.registration}>Register for this session</a>}
          {!preview && <details className="activity-details">
            <summary>View details <ChevronDown size={16} aria-hidden="true" /></summary>
            {item.body.split(/\r?\n/).filter(line => line.trim()).map((line, index) =>
              <p key={index}>{line.startsWith('#') ? <strong>{line.replace(/^#+\s*/, '')}</strong> : line}</p>
            )}
          </details>}
        </li>)}
      </ul>}
    </div>)}
  </div>;
}
