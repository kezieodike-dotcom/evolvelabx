import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { catalog } from '../../shared/metadata.mjs';
import { getSitemapEntries, getSitemapSections, isManagedDirectoryPath, sitemapIntro } from '../../shared/sitemap.mjs';
import type { Content } from '../content';
import { SiteLink } from './SiteLink';
import './sitemap-page.css';

const corePages = Object.fromEntries(Object.entries(catalog).filter(([path]) => !isManagedDirectoryPath(path)));

export function SitemapPage({ content }: { content: Content[] }) {
  const sections = getSitemapSections(getSitemapEntries(corePages, content));

  return <>
    <header className="page-hero sitemap-hero">
      <div className="container">
        <h1>Sitemap</h1>
        <p>{sitemapIntro}</p>
        <nav className="sitemap-jump-links" aria-label="Sitemap sections">
          {sections.map(section => <a href={`#${section.id}`} key={section.id}>
            {section.label} <ArrowDown size={15} aria-hidden="true" />
          </a>)}
        </nav>
      </div>
    </header>
    <div className="section container sitemap-directory">
      {sections.map(section => <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
        <h2 id={`${section.id}-title`}>{section.title}</h2>
        <div className="sitemap-group-grid">
          {section.groups.map(group => <div className="sitemap-group" key={group.title}>
            <h3>{group.title}</h3>
            <ul role="list">
              {group.links.map(link => <li key={link.path}>
                <SiteLink to={link.path}>{link.title} <ArrowUpRight size={15} aria-hidden="true" /></SiteLink>
              </li>)}
            </ul>
          </div>)}
        </div>
      </section>)}
    </div>
  </>;
}
