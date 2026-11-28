import { ArrowUpRight } from 'lucide-react';
import { whiteLabelApps } from '../whiteLabelApps';
import type { EnquiryOptions } from './Enquiry';

export function AppsPage({ open }: { open: (options?: EnquiryOptions) => void }) {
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
      {whiteLabelApps.map(({ id, title, Icon, summary }) => <article key={id} id={id} tabIndex={-1} className="app-card" aria-labelledby={`app-title-${id}`}>
        <span className="capability-icon"><Icon size={23} strokeWidth={1.7} aria-hidden="true" /></span>
        <h2 id={`app-title-${id}`}>{title}</h2>
        <p>{summary}</p>
      </article>)}
    </div>
  </>;
}
