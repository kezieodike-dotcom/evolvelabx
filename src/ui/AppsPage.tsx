import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { appsPath } from '../../shared/apps.mjs';
import type { publicApps } from '../siteContent';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink } from './SiteLink';
import { appPreviews } from './appPreviews';
import './apps-page.css';

type App = ReturnType<typeof publicApps>[number];
type OpenEnquiry = (options?: EnquiryOptions) => void;

function AppPreview({ id, priority = false }: { id: App['id']; priority?: boolean }) {
  const { image, alt } = appPreviews[id];
  return <img className="app-preview" src={image} alt={alt} width={1080} height={720}
    decoding="async" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} />;
}

export function AppsPage({ open, apps }: { open: OpenEnquiry; apps: App[] }) {
  return <>
    <section className="page-hero programs-hero">
      <div className="container">
        <h1>White-label mobile apps</h1>
        <p>Explore mobile apps we can tailor to your brand, from fintech and crypto to shopping and delivery.</p>
        <button type="button" className="button primary" onClick={() => open({ interest: 'software' })}>
          Discuss an app <ArrowUpRight size={18} aria-hidden="true" />
        </button>
      </div>
    </section>
    <div className="section container apps-grid">
      {apps.map((app, index) => <article key={app.id} id={app.id} tabIndex={-1} className="app-card" aria-labelledby={`app-title-${app.id}`}>
        <SiteLink to={app.path} className={`capability-card tone-${appPreviews[app.id].tone}`} aria-labelledby={`app-title-${app.id}`}>
          <AppPreview id={app.id} priority={index === 0} />
          <div className="capability-card-copy">
            <h2 id={`app-title-${app.id}`}>{app.title}</h2>
            <p>{app.summary}</p>
            <span className="capability-link" aria-hidden="true">View app details <ArrowUpRight size={16} /></span>
          </div>
        </SiteLink>
      </article>)}
    </div>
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
  return <article className={`app-detail tone-${appPreviews[app.id].tone}`}>
    <header className="section app-detail-header">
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
          <AppPreview id={app.id} priority />
          <figcaption>Illustrative app mockup</figcaption>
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
  </article>;
}
