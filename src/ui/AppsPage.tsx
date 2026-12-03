import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { appsPath } from '../../shared/apps.mjs';
import type { publicApps } from '../siteContent';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink } from './SiteLink';
import { previewFor } from './appPreviews';
import './apps-page.css';

type App = ReturnType<typeof publicApps>[number];
type OpenEnquiry = (options?: EnquiryOptions) => void;

function AppPreview({ app, priority = false }: { app: App; priority?: boolean }) {
  const { image, alt } = previewFor(app);
  return <img className="app-preview" src={image} alt={alt} width={1080} height={720}
    decoding="async" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} />;
}

function AppCollection({ id, title, summary, apps }: { id: string; title: string; summary: string; apps: App[] }) {
  if (!apps.length) return null;
  return <section id={id} className="section app-collection" aria-labelledby={`${id}-title`}>
    <div className="container">
      <h2 id={`${id}-title`}>{title}</h2>
      <p className="app-collection-intro">{summary}</p>
      <div className="apps-grid">
        {apps.map((app, index) => <article key={app.id} id={app.id} tabIndex={-1} className="app-card" aria-labelledby={`app-title-${app.id}`}>
          <SiteLink to={app.path} className={`capability-card tone-${previewFor(app).tone}`} aria-labelledby={`app-title-${app.id}`}>
            <AppPreview app={app} priority={id === 'white-label' && index === 0} />
            <div className="capability-card-copy">
              <h3 id={`app-title-${app.id}`}>{app.title}</h3>
              <p>{app.summary}</p>
              <span className="capability-link" aria-hidden="true">View app details <ArrowUpRight size={16} /></span>
            </div>
          </SiteLink>
        </article>)}
      </div>
    </div>
  </section>;
}

export function AppsPage({ open, apps }: { open: OpenEnquiry; apps: App[] }) {
  const branded = apps.filter(app => app.category === 'white-label');
  const custom = apps.filter(app => app.category === 'custom');
  return <>
    <section className="page-hero programs-hero">
      <div className="container">
        <h1>Mobile apps for your business</h1>
        <p>Choose a white-label starting point or explore a custom app built around how your team works.</p>
        <div className="app-catalog-actions">
          <button type="button" className="button primary" onClick={() => open({ interest: 'software' })}>
            Discuss an app <ArrowUpRight size={18} aria-hidden="true" />
          </button>
          {custom.length > 0 && <a className="text-link" href="#custom-apps">Explore custom apps <ArrowUpRight size={17} aria-hidden="true" /></a>}
        </div>
      </div>
    </section>
    <AppCollection id="white-label" title="White-label apps" summary="Start with an app for a familiar task. Choose the screens, branding and connections your business needs." apps={branded} />
    <AppCollection id="custom-apps" title="Custom apps" summary="Build around the people, records and approvals in your organization. Each example shows a first release you can scope with us." apps={custom} />
    <section className="home-cta container apps-cta" aria-labelledby="apps-cta-title">
      <div>
        <h2 id="apps-cta-title">Ready to build your app?</h2>
        <p>Tell us what your app needs to do and who will use it.</p>
      </div>
      <button type="button" className="button white-button" aria-haspopup="dialog"
        onClick={() => open({ intent: 'proposal', interest: 'software' })}>
        Discuss your app <ArrowUpRight size={18} aria-hidden="true" />
      </button>
    </section>
  </>;
}

export function AppDetail({ app, open }: { app: App; open: OpenEnquiry }) {
  const preview = previewFor(app);
  return <article className={`app-detail tone-${preview.tone}`}>
    <header data-page-hero className="section app-detail-header">
      <div className="container app-detail-layout">
        <div>
          <SiteLink to={appsPath} className="text-link app-back-link"><ArrowLeft size={16} aria-hidden="true" /> All mobile apps</SiteLink>
          <h1>{app.title}</h1>
          <p>{app.summary}</p>
          <button type="button" className="button primary" onClick={() => open({ intent: 'proposal', interest: 'software', project: app.title })}>
            Enquire about this app <ArrowUpRight size={18} aria-hidden="true" />
          </button>
        </div>
        <figure className="app-detail-preview">
          <AppPreview app={app} priority />
          <figcaption>
            {preview.caption ? <>{preview.caption} · <a href={preview.image}>View full-size mockup</a></> : 'Illustrative app mockup'}
          </figcaption>
        </figure>
      </div>
    </header>
    <section className="section container" aria-labelledby="app-features-title">
      <h2 id="app-features-title">What your app can include</h2>
      <dl className="app-detail-features">
        {app.features.map(([title, description]) => <div key={title}><dt>{title}</dt><dd>{description}</dd></div>)}
      </dl>
      {app.body && <p className="app-detail-notes">{app.body}</p>}
    </section>
    <section className="section app-delivery" aria-labelledby="app-workflow-title">
      <div className="container app-delivery-layout">
        <div>
          <h2 id="app-workflow-title">{app.scenario}</h2>
          <p>{app.walkthrough}</p>
        </div>
        <div className="app-scope">
          <h3>A possible first release</h3>
          <p>{app.deliverable}</p>
          <h3>What we’ll agree before quoting</h3>
          <p>{app.scope}</p>
          <button type="button" className="text-link" onClick={() => open({ intent: 'proposal', interest: 'software', project: app.title })}>
            Scope this app <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  </article>;
}
