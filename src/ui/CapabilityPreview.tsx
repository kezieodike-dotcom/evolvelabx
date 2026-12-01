import { ArrowDown, ArrowRight, CalendarDays, Check, CirclePlay, ClipboardList, Globe2, Inbox, Laptop, Smartphone, Sparkles, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import './capability-preview.css';

function PreviewWindow({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <div className={`capability-window ${className}`}>
    <div className="capability-window-bar"><i /><i /><i /><span>{label}</span></div>
    {children}
  </div>;
}

export function PreviewStage({ children }: { children: ReactNode }) {
  return <div className="capability-preview" aria-hidden="true">{children}</div>;
}

export type DashboardPreviewData = {
  label: string;
  heading: string;
  detail: string;
  metrics: [label: string, value: string][];
  rows: [reference: string, title: string, status: string, pending?: boolean][];
};

export function DashboardPreview({ data, Icon }: { data: DashboardPreviewData; Icon: LucideIcon }) {
  return <PreviewWindow label={data.label}>
    <div className="capability-window-content">
      <div className="capability-preview-title">
        <Icon /><div><strong>{data.heading}</strong><span>{data.detail}</span></div>
      </div>
      <div className="capability-preview-metrics">
        {data.metrics.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
      </div>
      <ul className="capability-preview-list">
        {data.rows.map(([reference, title, status, pending]) => <li key={reference}>
          <span>{reference}</span> {title} <strong className={pending ? 'capability-state is-pending' : 'capability-state'}>{status}</strong>
        </li>)}
      </ul>
    </div>
  </PreviewWindow>;
}

const previews = {
  consulting: <PreviewWindow label="Website review" className="capability-window-website">
    <div className="capability-window-content">
      <div className="capability-preview-title"><Globe2 /><div><strong>Website health</strong><span>Checks for visitors on mobile</span></div></div>
      <ul className="capability-preview-list">
        <li><Smartphone /> Mobile layout <strong className="capability-state">Passed</strong></li>
        <li><ClipboardList /> Contact form <strong className="capability-state is-pending">To fix</strong></li>
        <li><Laptop /> Page speed <strong className="capability-state">Improved</strong></li>
      </ul>
      <div className="capability-preview-foot">Next step <strong>Fix form errors <ArrowRight /></strong></div>
    </div>
  </PreviewWindow>,
  software: <DashboardPreview Icon={CalendarDays} data={{
    label: 'Reservations workspace', heading: 'Today’s bookings', detail: 'Front desk overview',
    metrics: [['Arrivals', '08'], ['Rooms ready', '12']],
    rows: [['09:30', 'Room 204', 'Ready'], ['11:00', 'Room 106', 'Preparing', true]],
  }} />,
  automation: <PreviewWindow label="AI workflow" className="capability-window-workflow">
    <div className="capability-window-content">
      <strong className="capability-preview-heading">Sort a new request</strong>
      <div className="capability-workflow-step"><Inbox /><div><strong>New email arrives</strong><span>Read the request</span></div></div>
      <ArrowDown className="capability-flow-arrow" />
      <div className="capability-workflow-step"><Sparkles /><div><strong>AI suggests a category</strong><span>Send it to the right queue</span></div></div>
      <ArrowDown className="capability-flow-arrow" />
      <div className="capability-workflow-step"><Users /><div><strong>A person checks it</strong><span>Approve or correct the suggestion</span></div></div>
    </div>
  </PreviewWindow>,
  training: <PreviewWindow label="Team training" className="capability-window-training">
    <div className="capability-window-content">
      <div className="capability-preview-title"><CirclePlay /><div><strong>Practice with your tools</strong><span>Team workshop</span></div></div>
      <div className="capability-lesson"><strong>Record a stock delivery</strong><span>Use a sample order to practice.</span></div>
      <ul className="capability-preview-list">
        <li><Check /> Find the purchase order</li>
        <li><Check /> Add the items received</li>
        <li><ClipboardList /> Check the new stock total</li>
      </ul>
    </div>
  </PreviewWindow>,
};

export type CapabilitySlug = keyof typeof previews;

export function isCapabilitySlug(slug: string): slug is CapabilitySlug {
  return Object.hasOwn(previews, slug);
}

export function CapabilityPreview({ slug }: { slug: CapabilitySlug }) {
  return <PreviewStage>{previews[slug]}</PreviewStage>;
}
