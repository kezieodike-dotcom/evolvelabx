import type { projects } from '../../shared/projects.mjs';
import { ArrowUpRight } from 'lucide-react';
import type { publicApps } from '../siteContent';
import { SiteLink } from './SiteLink';
import { DashboardPreview, PreviewStage } from './CapabilityPreview';
import { appPreviews } from './appPreviews';
import './apps-page.css';
import type { EnquiryOptions } from './Enquiry';

export function AppsPage({ open, apps, projects: availableProjects }: { open: (options?: EnquiryOptions) => void; apps: ReturnType<typeof publicApps>; projects: typeof projects }) {
  return <>
    <section className="page-hero programs-hero">
      <div className="container">
        <h1>White-label apps</h1>
        <p>Explore software we can tailor to your brand and the way your team works.</p>
        <button type="button" className="button primary" onClick={() => open({ interest: 'software' })}>
          Discuss an app <ArrowUpRight size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
    <div className="section container apps-grid">
      {apps.map(({ id, title, Icon, summary, body }) => {
        const project = availableProjects.find(entry => entry.id === id);
        const preview = appPreviews[id];
        return <article key={id} id={id} tabIndex={-1} className={`app-card capability-card tone-${preview?.tone ?? 'consulting'}`} aria-labelledby={`app-title-${id}`}>
          {preview && <PreviewStage><DashboardPreview data={preview} Icon={Icon} /></PreviewStage>}
          <div className="capability-card-copy">
            {preview && <span className="eyebrow">{preview.category}</span>}
            <h2 id={`app-title-${id}`}>{title}</h2>
            <p>{summary}</p>
            {body && <p>{body}</p>}
            <div className="app-card-actions">
              <button className="text-link app-enquire" type="button" onClick={() => open({ intent: 'proposal', interest: 'software', project: title })}>
                Enquire about this app <ArrowUpRight size={17} aria-hidden="true" />
              </button>
              {project && <SiteLink to={project.path} className="text-link">
                See what we can build <ArrowUpRight size={17} aria-hidden="true" />
              </SiteLink>}
            </div>
          </div>
        </article>;
      })}
    </div>
  </>;
}
