import { appPath, appDetails } from './apps.mjs';
import { projectGroups, projects } from './projects.mjs';

export const sitemapPath = '/sitemap';
export const sitemapIntro = 'Find the mobile app, website or business software you want to build.';

export const buildSearchTitles = {
  '/apps': 'White-label and custom mobile app development',
  '/apps/banking': 'Fintech and mobile banking app development',
  '/apps/crypto-investment': 'Crypto portfolio app development',
  '/apps/shopping': 'E-commerce mobile app development',
  '/apps/delivery': 'Delivery tracking app development',
  '/apps/marketplace': 'Multi-vendor marketplace app development',
  '/apps/booking': 'Appointment booking app development',
  '/apps/inventory': 'Barcode and inventory scanner app development',
  '/apps/custom': 'Custom mobile app development',
  '/projects': 'Custom software development by industry',
  '/projects/hotel': 'Custom hotel management software',
  '/projects/supermarket': 'Supermarket POS and inventory software',
  '/projects/online-store': 'Custom e-commerce website development',
  '/projects/restaurant': 'Restaurant ordering and booking software',
  '/projects/events': 'Event ticketing and venue software',
  '/projects/beauty-wellness': 'Salon and wellness booking software',
  '/projects/school': 'Custom school management software',
  '/projects/organization': 'Company websites, SEO and sales tools',
  '/projects/nonprofit': 'Nonprofit donation and volunteer software',
  '/projects/clinics': 'Clinic appointment software',
  '/projects/learning-platform': 'Custom learning platform development',
  '/projects/associations': 'Association membership software',
  '/projects/inventory': 'Warehouse inventory management software',
  '/projects/logistics': 'Custom logistics and delivery software',
  '/projects/property': 'Real estate listing and enquiry software',
  '/projects/field-services': 'Field service scheduling software',
  '/projects/manufacturing': 'Manufacturing order and inventory software',
  '/projects/hospitality-groups': 'Multi-location franchise software',
  '/projects/banking': 'Banking operations software',
  '/projects/crypto-investment': 'Investment operations software',
  '/projects/cooperatives': 'Cooperative and savings group software',
  '/projects/insurance': 'Insurance application workflow software',
  '/projects/invoice-payments': 'Custom invoicing and payment portals',
  '/projects/custom': 'Custom business software development',
};

const appPaths = appDetails.map(app => appPath(app.id));
const projectPaths = projects.map(project => project.path);
const prefixes = { training: 'training-sessions', program: 'program-updates', service: 'services', solution: 'solutions', project: 'projects', app: 'apps', blog: 'blog', resource: 'resources' };
const managedPath = /^\/(?:services|solutions|projects|apps|blog|resources|program-updates|training-sessions)\/[^/]+$/;

export const isManagedDirectoryPath = path => managedPath.test(path);

/** @param {{ kind: string, slug: string }} record */
function contentPath({ kind, slug }) {
  if (!Object.hasOwn(prefixes, kind) || !/^[a-z0-9-]+$/.test(slug)) return;
  if (kind === 'app' || kind === 'project') {
    if (!slug.startsWith(`${kind}-`)) return;
    const path = `/${prefixes[kind]}/${slug.slice(kind.length + 1)}`;
    return (kind === 'app' ? appPaths : projectPaths).includes(path) ? path : undefined;
  }
  return `/${prefixes[kind]}/${slug}`;
}

/**
 * @param {Record<string, string>} catalog
 * @param {{ kind: string, slug: string, title?: string, status?: string }[]} records
 */
export function getSitemapEntries(catalog, records = []) {
  const entries = new Map(Object.entries(catalog).map(([path, title]) => [path, buildSearchTitles[path] || title]));
  for (const record of records) {
    const path = contentPath(record);
    if (!path) continue;
    if (record.status === 'archived') entries.delete(path);
    else if (record.title && (record.status === 'published' || !record.status)) {
      entries.set(path, record.status === 'published' ? record.title : buildSearchTitles[path] || record.title);
    }
  }
  return entries;
}

/** @param {Map<string, string>} entries */
export function getSitemapSections(entries) {
  const matching = prefix => [...entries.keys()].filter(path => path.startsWith(`${prefix}/`));
  /** @param {string} title @param {string[]} paths */
  const group = (title, paths) => ({
    title,
    links: paths.flatMap(path => {
      const label = entries.get(path);
      return label ? [{ path, title: label }] : [];
    }),
  });
  return [
    { id: 'mobile-apps', label: 'Mobile apps', title: 'Mobile app development', groups: [group('White-label and custom apps', ['/apps', ...appPaths])] },
    { id: 'industry-software', label: 'Industry software', title: 'Software by industry', groups: [
      group('Explore all software projects', ['/projects', '/software-solutions']),
      ...projectGroups.map(({ id, title }) => group(title, projects.filter(project => project.group === id).map(project => project.path))),
    ] },
    { id: 'development-services', label: 'Services', title: 'Development and support', groups: [
      group('Work with Evolvelabx', ['/tech-team', ...matching('/services')]),
      group('Industry solutions', matching('/solutions')),
      group('Training and sessions', [...matching('/training'), ...matching('/training-sessions')]),
      group('Programs and updates', [...matching('/programs'), ...matching('/program-updates')]),
    ] },
    { id: 'helpful-resources', label: 'Guides', title: 'Guides and resources', groups: [
      group('Free templates and checklists', ['/resources', ...matching('/resources')]),
      group('Articles', ['/blog', ...matching('/blog')]),
    ] },
    { id: 'company', label: 'Company', title: 'Evolvelabx', groups: [group('Company and training', ['/', '/about', '/services', '/solutions', '/impact']), group('Legal and privacy', ['/legal', '/privacy', '/terms', '/cookies', '/accessibility'])] },
  ].map(section => ({ ...section, groups: section.groups.filter(({ links }) => links.length) }))
    .filter(section => section.groups.length);
}
