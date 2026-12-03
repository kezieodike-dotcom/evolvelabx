import { trainingSessionPath } from '../shared/training.mjs';
import { programUpdatePath } from '../shared/programs.mjs';
import { pageDefinitions } from '../shared/site-pages.mjs';
import { blogPath } from '../shared/blog.mjs';
import { resourcePath, sortResources, starterResources } from '../shared/resources.mjs';
import { projects } from '../shared/projects.mjs';
import { allContent } from './content';
import type { Content } from './content';
import { blogContent } from './blogContent';
import { appCatalog } from './appCatalog';

const projectEntries: Content[] = projects.map(({ id, title, summary, website, workspace, connections }) => ({
  slug: `project-${id}`, kind: 'project', title, summary, body: [website, workspace, connections].join('\n'),
}));
const appEntries: Content[] = appCatalog.map(({ id, title, summary }) => ({
  slug: `app-${id}`, kind: 'app', title, summary, body: '',
}));

const pages: Content[] = pageDefinitions.map(page => ({ ...page, kind: 'page', body: '' }));
export const siteContent = [...pages, ...allContent, ...blogContent, ...projectEntries, ...appEntries, ...starterResources];

export function publicResources(content: Content[]) {
  return sortResources(content.filter(item => item.kind === 'resource'));
}

export function publicBlogPosts(content: Content[]) {
  return content.filter(item => item.kind === 'blog').sort((a, b) =>
    (b.updated_at ?? '').localeCompare(a.updated_at ?? ''));
}

export function publicProjects(content: Content[]) {
  const entries = new Map(content.filter(item => item.kind === 'project').map(item => [item.slug, item]));
  return projects.flatMap(project => {
    const entry = entries.get(`project-${project.id}`);
    if (!entry) return [];
    const [website, workspace, connections] = entry.body.split('\n');
    return [{ ...project, title: entry.title, summary: entry.summary, fields: entry.fields, website: website || project.website,
      workspace: workspace || project.workspace, connections: connections || project.connections }];
  });
}

export function publicApps(content: Content[]) {
  const entries = new Map(content.filter(item => item.kind === 'app').map(item => [item.slug, item]));
  return appCatalog.flatMap(app => {
    const entry = entries.get(`app-${app.id}`);
    return entry ? [{ ...app, title: entry.title, summary: entry.summary, body: entry.body }] : [];
  });
}

export function contentLink(item: Pick<Content, 'kind' | 'slug'>) {
  switch (item.kind) {
    case 'page': return pageDefinitions.find(page => page.slug === item.slug)?.path || null;
    case 'blog': return blogPath(item.slug);
    case 'resource': return resourcePath(item.slug);
    case 'project': return `/projects/${item.slug.slice('project-'.length)}`;
    case 'app': return appCatalog.find(app => item.slug === `app-${app.id}`)?.path ?? null;
    case 'training': return trainingSessionPath(item.slug);
    case 'program': return programUpdatePath(item.slug);
    case 'service': return `/services/${item.slug}`;
    case 'solution': return `/solutions/${item.slug}`;
    default: return null;
  }
}
