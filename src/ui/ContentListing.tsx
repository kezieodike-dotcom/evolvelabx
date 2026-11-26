import { useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { routeKind, type Content } from '../content';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink as Link } from './SiteLink';
import { ConsultationCTA } from './ConsultationCTA';
import { EditorialImage } from './EditorialImage';

function ContentCard({ item }: { item: Content }) {
  return <Link to={`/${routeKind[item.kind]}/${item.slug}`} className={`content-card tone-${item.slug} ${item.image ? 'media-card' : ''}`}>
    {item.image && <div className="content-image">
      <EditorialImage src={item.image} sizes="(min-width: 1440px) 600px, (min-width: 600px) 45vw, calc(100vw - 40px)"/>
      {item.kind === 'work' && <span className="concept-tag">CONCEPT DEMONSTRATION</span>}
      <span className="image-arrow" aria-hidden="true"><ArrowUpRight size={20}/></span>
    </div>}
    <div className="card-copy">
      <div className="content-meta">{item.category || item.kind}{item.kind === 'insight' && <span>EVOLVELABX EDITORIAL</span>}</div>
      <h2 className="card-title">{item.title}</h2><p>{item.summary}</p>
      {!item.image && <span className="card-link">Explore solution <ArrowUpRight size={16}/></span>}
    </div>
  </Link>;
}
const configurations = {
  service: ['OUR CAPABILITIES', 'The right expertise for your next step.', 'Technology consulting, custom software, AI automation, websites and team training. Start with the challenge you need to solve.'],
  solution: ['INDUSTRY SOLUTIONS', 'Built around the way you work.', 'Explore connected tools and workflows shaped around your industry, your people and the systems you already use.'],
  work: ['CONCEPT DEMONSTRATIONS', 'See how the pieces could connect.', 'Explore illustrative approaches to real business challenges. These are concepts; approved client case studies will be added when available.'],
  insight: ['INSIGHTS & RESOURCES', 'Practical thinking. A clearer next step.', 'Useful questions and straightforward guidance on technology decisions, workflows and team adoption.'],
};
export function ContentListing({ kind, content, open }: { kind: Content['kind']; content: Content[]; open: (options?: EnquiryOptions) => void }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [label, title, description] = configurations[kind];
  const items = content.filter(item => item.kind === kind);
  const categories = ['All', ...new Set(items.map(item => item.category).filter((value): value is string => !!value))];
  const search = query.trim().toLowerCase();
  const visible = items.filter(item => (filter === 'All' || item.category === filter) && `${item.title} ${item.summary}`.toLowerCase().includes(search));
  const searchable = kind === 'work' || kind === 'insight';
  const reset = () => { setQuery(''); setFilter('All'); };
  return <>
    <section className="page-hero container"><span className="eyebrow">{label}</span><h1>{title}</h1><p>{description}</p></section>
    <section className="container section listing-section" aria-label={`${kind === 'insight' ? 'Insight' : kind === 'work' ? 'Concept' : kind === 'service' ? 'Service' : 'Solution'} collection`}>
      {searchable && <>
        <div className="filter-bar">
          <div className="filter-options" role="group" aria-label="Filter by topic">{categories.map(category => <button key={category} aria-pressed={filter === category} className={filter === category ? 'selected' : ''} onClick={() => setFilter(category)}>{category}</button>)}</div>
          <label className="search-box"><Search size={18} aria-hidden="true"/><input type="search" aria-label={`Search ${kind === 'work' ? 'demonstrations' : 'insights'}`} placeholder="Search by topic…" value={query} onChange={event => setQuery(event.target.value)}/></label>
        </div>
        <div className="results-summary"><p role="status" aria-live="polite" aria-atomic="true">{visible.length} {kind === 'work' ? visible.length === 1 ? 'concept' : 'concepts' : visible.length === 1 ? 'article' : 'articles'}{search || filter !== 'All' ? ' matching your filters' : ' to explore'}</p>{(search || filter !== 'All') && visible.length > 0 && <button className="text-link" onClick={reset}>Clear filters</button>}</div>
      </>}
      <div className={kind === 'service' ? 'service-list' : kind === 'solution' ? 'solution-list' : 'listing-grid'}>
        {visible.map((item, index) => kind === 'service' ? <Link className={`service-row tone-${item.slug}`} key={item.slug} to={`/services/${item.slug}`}><span className="row-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><div><h2>{item.title}</h2><p>{item.summary}</p></div><ArrowUpRight size={26} aria-hidden="true"/></Link> : <ContentCard key={item.slug} item={item}/>)}
      </div>
      {visible.length === 0 && <div className="empty-state"><Search size={32} aria-hidden="true"/><h2>{search || filter !== 'All' ? 'No matches for this search.' : 'More to come.'}</h2><p>{search || filter !== 'All' ? 'Try a shorter search or clear your filters to browse the collection.' : 'This collection is being updated. Contact us to discuss what you need.'}</p>{(search || filter !== 'All') && <button className="button primary" onClick={reset}>Clear filters</button>}</div>}
    </section>
    <ConsultationCTA open={open}/>
  </>;
}
