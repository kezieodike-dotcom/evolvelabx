import { useState } from 'react';
import { StaffPageStats } from './StaffPageStats';
import { Bell, BellDot, CheckCheck, FileText, Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { useStaffNotifications } from './useStaffNotifications';

const actions = {
  'client.changes_requested': 'Client requested project changes',
  'portal.feature_requested': 'Client requested a feature',
  'portal.critical_ticket': 'Critical client ticket',
  'lead.created': 'New website enquiry',
  'content.draft': 'Content draft saved',
  'content.published': 'Content published',
  'content.archived': 'Content archived',
};

export function AdminNotifications({ notifications, onOpen }: {
  notifications: ReturnType<typeof useStaffNotifications>;
  onOpen: (section: 'content' | 'enquiries' | 'portal', entity: string, action?: string) => void;
}) {
  const { items, unread, error, loading, saving, refresh, markRead } = notifications;
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const metrics = [
    { key: 'all', label: 'Recent', icon: Bell, tone: 'blue', value: items.length },
    { key: 'unread', label: 'Unread', icon: BellDot, tone: 'butter', value: items.filter(item => !item.read).length },
    { key: 'read', label: 'Read', icon: CheckCheck, tone: 'mint', value: items.filter(item => item.read).length },
  ] as const;
  const visible = items.filter(item => filter === 'all' || Boolean(item.read) === (filter === 'read'));
  return <section aria-labelledby="staff-notifications-heading">
    <div className="staff-page-heading">
      <div><h1 id="staff-notifications-heading" tabIndex={-1}>Notifications</h1>
        <p>{unread ? `${unread} unread overall` : 'Website and client activity'}</p>
      </div>
      {items.length > 0 && <Button type="button" variant="outline" disabled={!unread || saving}
        onClick={() => void markRead({ through: items[0].id })}><CheckCheck size={17} aria-hidden="true" /> Mark all read</Button>}
    </div>
    <StaffPageStats label="Recent notification stats and filters" busy={loading}
      stats={metrics.map(({ key, value, ...metric }) => ({
        ...metric, value: loading || error ? null : value, selected: key === filter,
        controls: 'staff-notification-list', disabled: loading || Boolean(error), onClick: () => setFilter(key),
      }))}
    />
    <div className="staff-card" id="staff-notification-list">
      {loading && <p className="staff-muted" role="status">Loading notifications…</p>}
      {error && <><p className="staff-feedback staff-feedback-error" role="alert">{error}</p>
        <Button type="button" variant="outline" onClick={() => void refresh()}>Retry notifications</Button></>}
      {!loading && !error && !visible.length && <div className="staff-enquiries-empty">
        <span className="staff-row-icon"><Bell size={18} aria-hidden="true" /></span><p>{filter === 'all' ? 'No notifications yet.' : `No recent ${filter} notifications.`}</p>
      </div>}
      {visible.length > 0 && <ul className="staff-notification-list staff-recent-list">{visible.map(item => {
        const enquiry = item.action === 'lead.created';
        const Icon = enquiry ? Inbox : FileText;
        return <li key={item.id} data-unread={!item.read}>
          <span className="staff-row-icon"><Icon size={17} aria-hidden="true" /></span>
          <button type="button" className="staff-notification-link" onClick={() => {
            if (!item.read) void markRead({ id: item.id });
            const client = item.action === 'client.changes_requested' || item.action.startsWith('portal.');
            onOpen(client ? 'portal' : enquiry ? 'enquiries' : 'content', item.entity, item.action);
          }}>
            <strong>{actions[item.action]}{!item.read && <span className="sr-only">, unread</span>}</strong>
            <small>{item.title || item.entity} · <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time></small>
          </button>
          {!item.read && <span className="staff-notification-dot" aria-hidden="true" />}
        </li>;
      })}</ul>}
    </div>
  </section>;
}
