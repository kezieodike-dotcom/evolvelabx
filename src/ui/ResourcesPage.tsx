import { ArrowRight, ChevronLeft, ClipboardCheck, Download, FileText, Globe, MessagesSquare, Workflow } from 'lucide-react';
import { resourceBlocks, resourceDownload, resourceImage, resourceLibraryIntro, resourcePath, resourcesPath } from '../../shared/resources.mjs';
import type { Content } from '../content';
import { SiteLink as Link } from './SiteLink';
import './resources.css';

const starterCovers = {
  'founder-startup-checklist': { Icon: ClipboardCheck, tone: 'mint', label: 'Checklist' },
  'website-launch-checklist': { Icon: Globe, tone: 'blue', label: 'Checklist' },
  'software-project-brief': { Icon: FileText, tone: 'peach', label: 'Template' },
  'ai-workflow-worksheet': { Icon: Workflow, tone: 'lavender', label: 'Worksheet' },
  'customer-interview-guide': { Icon: MessagesSquare, tone: 'gold', label: 'Guide' },
};

function coverFor(slug: string) {
  return Object.hasOwn(starterCovers, slug)
    ? starterCovers[slug as keyof typeof starterCovers]
    : { Icon: FileText, tone: 'mint', label: 'Resource' };
}

function ResourceCover({ resource }: { resource: Content }) {
  const { Icon, tone } = coverFor(resource.slug);
  const headings = resourceBlocks(resource.body).flatMap(block => block.type === 'heading' ? [block.text] : []).slice(0, 3);
  return <div className="resource-cover" data-tone={tone} aria-hidden="true">
    <div className="resource-sheet">
      <span className="resource-sheet-brand">Evolvelabx</span>
      <strong>{resource.title}</strong>
      <div className="resource-sheet-lines">
        {headings.length ? headings.map((heading, index) => <span key={index}><i />{heading}</span>) : <span><i />{resource.summary}</span>}
      </div>
    </div>
    <Icon className="resource-cover-icon" size={28} strokeWidth={1.65} />
  </div>;
}

export function ResourceCards({ resources, rail = false }: { resources: Content[]; rail?: boolean }) {
  return <ul className={rail ? 'resource-cards resource-rail' : 'resource-cards'}>
    {resources.map(resource => <li key={resource.slug}>
      <Link to={resourcePath(resource.slug)} className="resource-card">
        <ResourceCover resource={resource} />
        <div className="resource-card-copy">
          <span className="resource-type">{coverFor(resource.slug).label}</span>
          <h3>{resource.title}</h3>
          <p>{resource.summary}</p>
          <ArrowRight className="resource-card-arrow" size={19} aria-hidden="true" />
        </div>
      </Link>
    </li>)}
  </ul>;
}

export function HomeResources({ resources }: { resources: Content[] }) {
  if (!resources.length) return null;
  return <section className="section home-resources" id="home-resources" aria-labelledby="home-resources-title">
    <div className="container">
      <div className="resource-section-top">
        <div>
          <h2 id="home-resources-title">Free resources for your business</h2>
          <p>{resourceLibraryIntro}</p>
        </div>
        <Link to={resourcesPath} className="text-link">View all resources <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
      <ResourceCards resources={resources.slice(0, 5)} rail />
    </div>
  </section>;
}

export function ResourcesPage({ resources }: { resources: Content[] }) {
  return <>
    <section data-page-hero className="section resource-page-hero">
      <div className="container">
        <h1>Free resource library</h1>
        <p>{resourceLibraryIntro}</p>
      </div>
    </section>
    <section className="section container" aria-labelledby="browse-resources">
      <h2 id="browse-resources" className="resource-library-heading">Browse resources</h2>
      {resources.length ? <ResourceCards resources={resources} /> : <p>New resources will appear here when they’re published.</p>}
    </section>
  </>;
}

export function ResourceBody({ body }: { body: string }) {
  return <>{resourceBlocks(body).map((block, index) => {
    switch (block.type) {
      case 'heading': return <h2 id={`section-${index}`} key={index}>{block.text}</h2>;
      case 'subheading': return <h3 key={index}>{block.text}</h3>;
      case 'paragraph': return <p key={index}>{block.text}</p>;
      case 'source': return <p className="resource-source" key={index}><a href={block.url}>{block.text}</a></p>;
      case 'list': return <ul key={index}>{block.items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
    }
  })}</>;
}

export function ResourceDetail({ resource }: { resource: Content }) {
  const photo = resourceImage(resource.slug);
  const blocks = resourceBlocks(resource.body);
  const headings = blocks.flatMap((block, index) => block.type === 'heading' ? [{ label: block.text, index }] : []);
  return <article>
    <header data-page-hero className="section resource-page-hero">
      <div className="container resource-hero-layout">
        <div className="resource-detail-heading">
          <Link to={resourcesPath} className="text-link"><ChevronLeft size={16} aria-hidden="true" /> All resources</Link>
          <h1>{resource.title}</h1>
          <p>{resource.summary}</p>
          <a className="button primary" href={resourceDownload(resource)} download={`${resource.slug}.txt`}>
            Download as text <Download size={17} aria-hidden="true" />
          </a>
        </div>
        {photo && <figure className="resource-figure">
          <img src={photo.src} alt={photo.alt} />
          <figcaption>{photo.caption}</figcaption>
        </figure>}
      </div>
    </header>
    <div className="section container resource-reading-layout">
      {headings.length > 1 && <nav className="resource-contents" aria-label="In this guide">
        <strong>In this guide</strong>
        <ul>{headings.map(({ label, index }) => <li key={index}><a href={`#section-${index}`}>{label}</a></li>)}</ul>
      </nav>}
      <div className="resource-detail-body"><ResourceBody body={resource.body} /></div>
    </div>
  </article>;
}
