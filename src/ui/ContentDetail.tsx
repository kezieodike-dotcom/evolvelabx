import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import { Content, routeKind, steps, stepDetails } from '../content';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink as Link } from './SiteLink';
import { ArticleBody } from './ArticleBody';
import { ConsultationCTA } from './ConsultationCTA';
const collectionNames = { service: 'Services', solution: 'Solutions', work: 'Concepts', insight: 'Insights' };
export function ContentDetail({ item, content, open }: { item: Content; content: Content[]; open: (options?: EnquiryOptions) => void }) {
  const related = content.filter(other => other.kind === item.kind && other.slug !== item.slug).slice(0, 2);
  const interest = item.kind === 'service' ? item.slug : item.slug === 'hospitality' ? 'hospitality' : undefined;
  const editorial = item.kind === 'insight';
  return <>
    <section className="page-hero container detail-hero">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><ol>
        <li><Link to="/">Home</Link></li><li><Link to={`/${routeKind[item.kind]}`}>{collectionNames[item.kind]}</Link></li><li><span aria-current="page">{item.title}</span></li>
      </ol></nav>
      <span className="eyebrow">{item.kind === 'work' ? 'CONCEPT DEMONSTRATION' : item.category || collectionNames[item.kind]}</span>
      <h1>{item.title}</h1><p>{item.summary}</p>
      {!editorial && <button className="button primary" onClick={() => open({ interest })}>{item.slug === 'training' ? 'Discuss team training' : 'Discuss your project'}<ArrowUpRight size={18}/></button>}
    </section>
    <section className="container detail-body">
      <article>
        {item.image && <figure><img src={item.image} width={1376} height={768} alt={`${item.title} — illustrative concept`}/><figcaption>Illustrative image. {item.kind === 'work' ? 'Concept demonstration, not a deployed client system.' : ''}</figcaption></figure>}
        <ArticleBody body={item.body}/>
        {item.kind === 'service' && <>
          <h2>How we work together</h2><ol>{steps.map((step, index) => <li key={step}><strong>{step}.</strong> {stepDetails[index]}</li>)}</ol>
          <details><summary>What does an engagement cost?</summary><p>We provide custom quotations after understanding your goals, scope and dependencies. Share an optional budget range in your enquiry to help shape the conversation.</p></details>
          <details><summary>Will our team receive training and support?</summary><p>We agree training, documentation, handover and any ongoing maintenance as part of the scope, before implementation begins.</p></details>
        </>}
      </article>
      <aside aria-label={editorial ? 'Continue reading' : 'Project information'}>
        {item.audience && <><span className="eyebrow">WHO IT’S FOR</span><p>{item.audience}</p></>}
        {item.deliverables && <><h2 className="aside-title">What we can deliver</h2><ul>{item.deliverables.map(deliverable => <li key={deliverable}><Check size={16} aria-hidden="true"/>{deliverable}</li>)}</ul></>}
        <h2 className="aside-title">{editorial ? 'Put the idea to work.' : 'Start with your challenge.'}</h2>
        <p>{editorial ? 'Have a similar question in your business? We can help you explore a practical next step.' : 'Share your goals, current tools and what needs to improve. We’ll discuss the scope before recommending a solution.'}</p>
        <button className={editorial ? 'text-link' : 'button primary'} onClick={() => open({ interest })}>Start a conversation <ArrowRight size={16}/></button>
        {related.length > 0 && <div className="related-reading"><h2 className="aside-title">{editorial ? 'Keep reading' : `Explore ${collectionNames[item.kind].toLowerCase()}`}</h2>{related.map(other => <Link key={other.slug} to={`/${routeKind[other.kind]}/${other.slug}`}>{other.title}</Link>)}</div>}
      </aside>
    </section>
    {!editorial && <ConsultationCTA open={open}/>}
  </>;
}
