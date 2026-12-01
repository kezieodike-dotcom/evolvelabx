import { ArrowUpRight } from 'lucide-react';
import { IntegrationShowcase } from '@/components/ui/integration-showcase';
import { projectGroups, projects } from '../../shared/projects.mjs';
import { images } from '../media';
import { projectIcons } from '../projectVisuals';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink } from './SiteLink';

import { defaultFeatured } from '../../shared/site-pages.mjs';

function showcaseItem(project: (typeof projects)[number]) {
  return {
    href: project.path,
    title: project.title,
    description: project.summary,
    icon: projectIcons[project.id],
  };
}

const pageSize = 6;

export function ProjectShowcase({ open, projects: available, catalog = false, asPage = catalog, featuredIds = defaultFeatured }: {
  open: (options?: EnquiryOptions) => void; projects: typeof projects; catalog?: boolean; asPage?: boolean; featuredIds?: string[];
}) {
  const title = asPage ? 'All project types' : 'Projects we build';
  if (!available.length) {
    const Heading = asPage ? 'h1' : 'h2';
    return catalog && <section className="section container"><Heading>{title}</Heading><p>No project types are published yet.</p></section>;
  }
  const catalogGroups = projectGroups.map(group => ({
    ...group,
    items: available.filter(project => project.group === group.id).map(showcaseItem),
  })).filter(group => group.items.length);
  const preferred = featuredIds.flatMap(id => available.filter(project => project.id === id));
  const ordered = [...preferred, ...available.filter(project => !featuredIds.includes(project.id))];
  const featuredGroups = Array.from({ length: Math.ceil(ordered.length / pageSize) }, (_, page) => ({
    id: `project-page-${page + 1}`,
    items: ordered.slice(page * pageSize, (page + 1) * pageSize).map(showcaseItem),
  }));
  return <IntegrationShowcase id="projects-we-build" title={title}
    subtitle="Get your website, staff tools, and connected systems through one request."
    illustrationSrc={images.software} groups={catalog ? catalogGroups : featuredGroups} asPage={asPage} paginate={!catalog}
    action={<button type="button" className="button primary" onClick={() => open({ intent: 'proposal', interest: 'software' })}>
      Start a project <ArrowUpRight size={18} aria-hidden="true" />
    </button>}
    footer={!catalog && <SiteLink to="/projects" className="text-link">View all project types <ArrowUpRight size={18} aria-hidden="true" /></SiteLink>} />;
}
