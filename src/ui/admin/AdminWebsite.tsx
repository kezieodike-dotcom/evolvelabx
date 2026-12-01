import { ArrowRight, BookOpen, BriefcaseBusiness, CalendarDays, ExternalLink, FileText, GraduationCap, Layers3, PanelsTopLeft } from 'lucide-react';
import type { Content } from '../../content';
import type { ContentTarget } from './AdminContent';

const collections = [
  { kind: 'service', label: 'Services', action: 'Edit services', url: '/#capabilities', icon: Layers3, tone: 'mint' },
  { kind: 'solution', label: 'Industry solutions', action: 'Edit industry solutions', url: '/#home-industries-title', icon: Layers3, tone: 'blue' },
  { kind: 'program', label: 'Program updates', action: 'Edit program updates', url: '/services#program-updates', icon: CalendarDays, tone: 'lavender' },
  { kind: 'training', label: 'Training schedule', action: 'Edit training schedule', url: '/solutions#training-schedule-title', icon: GraduationCap, tone: 'butter' },
  { kind: 'blog', label: 'Blog', action: 'Edit articles', url: '/blog', icon: BookOpen, tone: 'peach' },
  { kind: 'project', label: 'Project catalog', action: 'Edit projects', url: '/projects', icon: BriefcaseBusiness, tone: 'aqua' },
  { kind: 'app', label: 'White-label apps', action: 'Edit app listings', url: '/apps', icon: PanelsTopLeft, tone: 'lime' },
] satisfies Array<{ kind: Content['kind']; label: string; action: string; url: string; icon: typeof Layers3; tone: string }>;

const pages = [
  { label: 'Home', url: '/' }, { label: 'About & contact', url: '/about' }, { label: 'Our impact', url: '/impact' }, { label: 'Custom software', url: '/software-solutions' },
  { label: 'Privacy notice', url: '/privacy' }, { label: 'Terms of use', url: '/terms' },
  { label: 'Cookies & analytics', url: '/cookies' }, { label: 'Accessibility', url: '/accessibility' },
];

export function AdminWebsite({ publicOrigin, onContent }: { publicOrigin: string; onContent: (target: ContentTarget) => void }) {
  return <section aria-labelledby="staff-website-heading">
    <div className="staff-page-heading"><div>
      <h1 id="staff-website-heading" tabIndex={-1}>Site pages</h1>
      <p>Find the page you want to update, then open its entries in the Content Library.</p>
    </div></div>
    <section className="staff-directory-editable" aria-labelledby="staff-editable-sections">
      <h2 id="staff-editable-sections">Editable sections</h2>
      <div className="staff-directory-grid">
        {collections.map(({ kind, label, action, url, icon: Icon, tone }) => <article key={kind} className="staff-card staff-directory-card" data-tone={tone}>
          <div className="staff-card-heading"><h3>{label}</h3><Icon size={19} aria-hidden="true" /></div>
          <div className="staff-directory-actions">
            <button type="button" className="staff-card-link" onClick={() => onContent({ kind })}>{action} <ArrowRight size={15} aria-hidden="true" /></button>
            <a className="staff-card-link staff-directory-view" aria-label={`View on site (${label})`} href={publicOrigin + url} target="_blank" rel="noreferrer">View on site <ExternalLink size={15} aria-hidden="true" /></a>
          </div>
        </article>)}
      </div>
    </section>
    <section className="staff-card staff-directory-pages" aria-labelledby="staff-public-pages">
      <h2 id="staff-public-pages">Public page shortcuts</h2>
      <ul className="staff-recent-list">{pages.map(({ label, url }) => <li key={url}>
        <span className="staff-row-icon"><FileText size={16} aria-hidden="true" /></span>
        <strong>{label}</strong>
        <a className="staff-card-link staff-directory-view" aria-label={`View on site (${label})`} href={publicOrigin + url} target="_blank" rel="noreferrer">View on site <ExternalLink size={15} aria-hidden="true" /></a>
      </li>)}</ul>
    </section>
  </section>;
}
