import { blogPath, blogPosts } from './blog.mjs';
import { trainingPath, trainingTracks } from './training.mjs';
import { programPath, programProfiles } from './programs.mjs';
import { projects } from './projects.mjs';
import { appPath, appsPath, appDetails } from './apps.mjs';
import { resourceLibraryIntro, resourcePath, resourcesPath, starterResources } from './resources.mjs';
import { buildSearchTitles, sitemapIntro, sitemapPath } from './sitemap.mjs';

export const DEFAULT_SITE_ORIGIN = 'https://evolvelabx.vercel.app';
export const christmasOfferPath = '/christmas-offer';
export const techTeamPath = '/tech-team';
export const catalog = {
  ...Object.fromEntries(trainingTracks.map(t => [trainingPath(t.id), t.title])),
  ...Object.fromEntries(programProfiles.map(p => [programPath(p.id), p.title])),
  ...Object.fromEntries(blogPosts.map(post => [blogPath(post.slug), post.title])),
  ...Object.fromEntries(starterResources.map(resource => [resourcePath(resource.slug), resource.title])),
  ...Object.fromEntries(projects.map(project => [project.path, project.title])),
  ...Object.fromEntries(appDetails.map(app => [appPath(app.id), app.title])),
  '/': 'Technology consulting, software & AI automation', '/services':'Programs & projects', '/solutions':'Training for organizations', '/about':'About & contact Evolvelabx', '/privacy':'Privacy notice', '/terms':'Terms of use', '/cookies':'Cookies & analytics', '/accessibility':'Accessibility', '/admin':'Staff workspace',
  '/projects':'All project types',
  [resourcesPath]:'Free resource library',
  '/portal':'Client portal', '/refer':'Talk to Evolvelabx',
  '/software-solutions':'Custom software for your industry', [appsPath]:'White-label and custom mobile apps', '/blog':'Blog', '/impact':'Our impact',
  [christmasOfferPath]:'Christmas 2026 project offer · 50% off',
  [techTeamPath]:'Your tech team for software and managed IT',
  [sitemapPath]:'Sitemap for apps and software development',
  '/services/consulting':'Technology consulting', '/services/software':'Software engineering', '/services/automation':'AI & workflow automation', '/services/websites':'Websites & e-commerce', '/services/training':'Training & managed support',
  '/solutions/hospitality':'Hospitality technology', '/solutions/retail':'Retail & commerce', '/solutions/corporate':'Corporate operations', '/solutions/nonprofits':'Nonprofits & institutions', '/solutions/education':'Education',
};
const descriptions = {
  ...Object.fromEntries(trainingTracks.map(t => [trainingPath(t.id), t.summary])),
  ...Object.fromEntries(programProfiles.map(p => [programPath(p.id), p.detail])),
  '/company-profile.html':'Explore Evolvelabx capabilities in software, consulting, automation and training.',
  '/projects':'Browse website, software and infrastructure builds for hotels, schools, stores, companies and other organizations.',
  ...Object.fromEntries(projects.map(project => [project.path, project.summary])),
  [appsPath]:'Explore branded mobile apps for commerce and operations, plus custom apps for schools, clinics, training providers, field teams and member organizations.',
  ...Object.fromEntries(appDetails.map(app => [appPath(app.id), app.summary])),
  '/blog':'Practical guides on improving websites, using AI in your workflow and training your team.',
  [resourcesPath]:resourceLibraryIntro,
  ...Object.fromEntries(starterResources.map(resource => [resourcePath(resource.slug), resource.summary])),
  '/impact':'Meet organizations Evolvelabx has worked with and see how we approach tracking the results of digital projects.',
  ...Object.fromEntries(blogPosts.map(post => [blogPath(post.slug), post.summary])),
  '/software-solutions':'Custom software and systems integration for hotels, supermarkets, banks and organizations. Connect reservations, inventory, approvals and daily operations.',
  [christmasOfferPath]:'Get your project at half the cost from 4 through 28 December 2026. The Christmas offer closes at the end of 28 December, Lagos time.',
  [techTeamPath]:'Evolvelabx builds websites and apps, connects your business tools, and helps manage hosting, backups, updates and day-to-day IT support.',
  [sitemapPath]:sitemapIntro,
  '/':'Technology consulting, custom software, AI automation and practical team training. Connect your systems and improve the way your business works with Evolvelabx.',
  '/services':'Explore startup cohorts, hands-on AI workshops, founder showcases and industry research. See the activities, audience and expected outcomes for each program.',
  '/solutions':'Evolvelabx delivers practical technology training for organizations. Plan team workshops on AI, digital productivity or onboarding for new business systems.',
  '/about':'Meet the owners of Evolvelabx, learn about our development team, and get in touch to hire a developer, request a proposal or discuss a partnership.',
  '/services/consulting':'Review your systems, understand process bottlenecks and plan your next technology investment with a practical roadmap for your business.',
  '/services/software':'Build custom web applications, internal tools and integrations around the way your business works, with testing, documentation and handover.',
  '/services/automation':'Connect your tools and reduce repetitive work with practical AI and workflow automation, human approval steps, monitoring and team training.',
  '/services/websites':'Create responsive websites and e-commerce experiences with clear content, accessible interfaces, payment integration and publishing guidance.',
  '/services/training':'Help your team use technology confidently with role-based workshops, practical guides, adoption support and scoped maintenance plans.',
  '/solutions/hospitality':'Explore direct booking, guest records, reservations and operational integrations tailored to your property and existing hospitality systems.',
  '/solutions/retail':'Connect storefronts, product records, payments and inventory workflows around the needs of your retail business and existing tools.',
  '/solutions/corporate':'Improve corporate workflows with connected internal tools, reporting, approvals and practical training for the people who use them.',
  '/solutions/nonprofits':'Explore practical digital tools for programme delivery, donor records and reporting, shaped around your nonprofit or institution.',
  '/solutions/education':'Explore connected administration, learning workflows and staff enablement for education providers and their teams.',
  '/privacy':'Read how website enquiries and optional analytics are handled, including the company and legal details that must be approved before public launch.',
  '/terms':'Read the draft terms for using the Evolvelabx website and submitting enquiries. Project scope and appointments require separate agreement.',
  '/cookies':'Understand optional analytics, browser preference storage and how to change your choice without affecting navigation or enquiry submission.',
  '/accessibility':'Read the website’s accessibility approach, keyboard and reduced-motion support, and how to report a barrier through the contact form.',
  '/admin':'Private Evolvelabx staff workspace. Authorized access is required.',
  '/portal':'Sign in to follow project milestones, requests and technical support.',
  '/refer':'Talk to Evolvelabx about software projects and managed IT support.',
};
export const draftPolicyPaths = new Set(['/privacy','/terms']);
export const socialCardTitles = {
  ...catalog,
  ...buildSearchTitles,
  '/company-profile.html': 'Company capabilities overview',
  '/404': 'Page not found',
};
export const normalizePath = value => new URL(value, 'https://route.invalid').pathname.replace(/\/+$/, '') || '/';
export const isPortalPath = path => /^\/portal(?:\/|$)/.test(path);
export const referralCodeForPath = path => /^\/refer\/([A-Za-z0-9_-]{12,128})$/.exec(path)?.[1] || '';
export const isReferralPath = path => path === '/refer' || Boolean(referralCodeForPath(path));
export const isWorkspacePath = path => path === '/admin' || isPortalPath(path) || isReferralPath(path);
export function contactRedirect(url) {
  const match = /^\/contact(?:\.html)?\/?(\?.*)?$/.exec(url);
  return match ? '/about' + (match[1] || '') : null;
}
export const isRetiredPublicPath = path => /^\/(?:insights|work)(?:\.html)?(?:\/|\?|$)/.test(path);
function socialCardRoute(path) {
  if (path.startsWith('/training-sessions/')) return '/solutions';
  if (path.startsWith('/program-updates/')) return '/services';
  if (Object.hasOwn(socialCardTitles, path)) return path;
  const collection = '/' + path.split('/')[1];
  return Object.hasOwn(catalog, collection) ? collection : '/';
}
export function socialCardPath(route) {
  const name = route === '/' ? 'home' : route.slice(1).replace(/\.html$/, '').replaceAll('/', '-');
  return `/social/cards/${name}.jpg`;
}
/**
 * @param {string} path
 * @param {{origin?: string, item?: {title?: string, summary?: string, status?: string, updated_at?: string, fields?: {seoTitle?: string, seoDescription?: string, coverImage?: string, coverAlt?: string}}, found?: boolean}} options
 */
export function getPageMetadata(path, { origin, item, found } = {}) {
  const normalized = normalizePath(path);
  const siteOrigin = new URL(origin || DEFAULT_SITE_ORIGIN).origin;
  const basePath = isPortalPath(normalized) ? '/portal' : isReferralPath(normalized) ? '/refer' : normalized;
  found ??= Object.hasOwn(catalog, basePath) || basePath === '/company-profile.html' || item?.status === 'published';
  const published = item?.status === 'published' ? item : undefined;
  const blogArticle = found && /^\/blog\/[^/]+$/.test(normalized);
  const seo = blogArticle ? published?.fields : undefined;
  const title = `${found ? seo?.seoTitle || published?.title || socialCardTitles[basePath] || 'Evolvelabx' : 'Page not found'} | EVOLVELABX`;
  const cardRoute = socialCardRoute(found ? basePath : '/404');
  const description = found ? seo?.seoDescription || published?.summary || descriptions[basePath] || descriptions[`/${normalized.split('/')[1]}`] || descriptions['/'] : 'This page could not be found. Explore Evolvelabx services or contact the team to find the right next step.';
  return {
    path: isWorkspacePath(basePath) ? basePath : normalized, origin: siteOrigin, title, description,
    url: new URL(basePath, siteOrigin).href,
    image: new URL(seo?.coverImage || socialCardPath(cardRoute), siteOrigin).href,
    imageAlt: seo?.coverImage
      ? seo.coverAlt || `${published?.title || catalog[normalized] || 'Evolvelabx article'} cover image`
      : `Evolvelabx — ${socialCardTitles[cardRoute]}`,
    headline: blogArticle ? published?.title || catalog[normalized] : undefined,
    customImage: Boolean(seo?.coverImage),
    type: blogArticle ? 'article' : 'website',
    modified: blogArticle ? published?.updated_at : undefined,
    robots: isWorkspacePath(basePath) ? 'noindex, nofollow' : !found || draftPolicyPaths.has(normalized) ? 'noindex, follow' : 'index, follow'
  };
}
export const escapeHtml = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function renderMetadataHead(meta) {
  const tag = (key, value, property = false) => `<meta ${property ? 'property' : 'name'}="${key}" content="${escapeHtml(value)}" data-site-meta />`;
  const graph = [
    { '@type':'Organization', '@id':`${meta.origin}/#organization`, name:'EVOLVELABX', url:`${meta.origin}/`, logo:new URL('/brand/evolve-on-light.webp', meta.origin).href },
    { '@type':'WebSite', '@id':`${meta.origin}/#website`, name:'EVOLVELABX', url:`${meta.origin}/`, publisher:{'@id':`${meta.origin}/#organization`} }
  ];
  if (meta.path !== '/' && !meta.robots.startsWith('noindex')) {
    const crumbs = [{ '@type':'ListItem', position:1, name:'Home', item:`${meta.origin}/` }];
    if (/^\/(training|training-sessions)\//.test(meta.path)) crumbs.push({ '@type':'ListItem', position:2, name:'Training', item:`${meta.origin}/solutions` });
    if (/^\/(programs|program-updates)\//.test(meta.path)) crumbs.push({ '@type':'ListItem', position:2, name:'Programs', item:`${meta.origin}/services` });
    if (meta.type === 'article') crumbs.push({ '@type':'ListItem', position:2, name:'Blog', item:`${meta.origin}/blog` });
    if (meta.path.startsWith(`${resourcesPath}/`)) crumbs.push({ '@type':'ListItem', position:2, name:'Resources', item:`${meta.origin}${resourcesPath}` });
    if (meta.path.startsWith(`${appsPath}/`)) crumbs.push({ '@type':'ListItem', position:2, name:'Apps', item:`${meta.origin}${appsPath}` });
    if (meta.path.startsWith('/projects/')) crumbs.push({ '@type':'ListItem', position:2, name:'Projects', item:`${meta.origin}/projects` });
    const headline = meta.headline || meta.title.replace(' | EVOLVELABX','');
    crumbs.push({ '@type':'ListItem', position:crumbs.length+1, name:headline, item:meta.url });
    graph.push({ '@type':'BreadcrumbList', itemListElement:crumbs });
    if (meta.type === 'article') graph.push({
      '@type':'BlogPosting', headline, description:meta.description, image:[meta.image], url:meta.url,
      mainEntityOfPage:meta.url, author:{ '@id':`${meta.origin}/#organization` }, publisher:{ '@id':`${meta.origin}/#organization` },
      ...(meta.modified && {dateModified:meta.modified})
    });
  }
  return [
    `<title data-site-meta>${escapeHtml(meta.title)}</title>`,
    tag('description',meta.description), tag('robots',meta.robots), tag('site-origin',meta.origin),
    `<link rel="canonical" href="${escapeHtml(meta.url)}" data-site-meta />`,
    ...[['title',meta.title],['description',meta.description],['type',meta.type],['url',meta.url],['site_name','EVOLVELABX'],['locale','en_GB'],['image',meta.image],['image:type','image/jpeg'],...(meta.customImage ? [] : [['image:width','1200'],['image:height','630']]),['image:alt',meta.imageAlt]].map(([key,value])=>tag(`og:${key}`,value,true)),
    ...[['card','summary_large_image'],['title',meta.title],['description',meta.description],['image',meta.image],['image:alt',meta.imageAlt]].map(([key,value])=>tag(`twitter:${key}`,value)),
    `<script type="application/ld+json" data-site-meta>${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>`
  ].join('\n');
}
export function injectMetadata(html, meta) {
  return html.replace(/<!-- site-meta:start -->[\s\S]*?<!-- site-meta:end -->/, () => `<!-- site-meta:start -->\n${renderMetadataHead(meta)}\n<!-- site-meta:end -->`);
}
