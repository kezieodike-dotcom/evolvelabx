export const DEFAULT_SITE_ORIGIN = 'https://evolvelabx.vercel.app';
export const catalog = {
  '/': 'Technology consulting, software & AI automation', '/services':'Programs & projects', '/solutions':'Training for organizations', '/about':'About & contact Evolvelabx', '/privacy':'Privacy notice', '/terms':'Terms of use', '/cookies':'Cookies & analytics', '/accessibility':'Accessibility', '/admin':'Staff workspace',
  '/software-solutions':'Custom software for your industry', '/apps':'White-label apps', '/blog':'Blog',
  '/services/consulting':'Technology consulting', '/services/software':'Software engineering', '/services/automation':'AI & workflow automation', '/services/websites':'Websites & e-commerce', '/services/training':'Training & managed support',
  '/solutions/hospitality':'Hospitality technology', '/solutions/retail':'Retail & commerce', '/solutions/corporate':'Corporate operations', '/solutions/nonprofits':'Nonprofits & institutions', '/solutions/education':'Education',
};
const descriptions = {
  '/apps':'Explore white-label software for hotels, schools, organizations, supermarkets, banking, investment and inventory.',
  '/blog':'Practical guides on improving websites, using AI in your workflow and training your team.',
  '/software-solutions':'Custom software and systems integration for hotels, supermarkets, banks and organizations. Connect reservations, inventory, approvals and daily operations.',
  '/':'Technology consulting, custom software, AI automation and practical team training. Connect your systems and improve the way your business works with Evolvelabx.',
  '/services':'Explore Evolvelabx’s sample lineup of recurring startup cohorts, hands-on AI workshops, startup showcases and industry research projects.',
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
  '/admin':'Private Evolvelabx staff workspace. Authorized access is required.'
};
const privatePaths = new Set(['/admin','/privacy','/terms','/cookies','/accessibility']);
export const draftPolicyPaths = new Set(['/privacy','/terms']);
export const heroRoutes = Object.keys(catalog).filter(path => !privatePaths.has(path));
export const normalizePath = value => new URL(value, 'https://route.invalid').pathname.replace(/\/+$/, '') || '/';
export function contactRedirect(url) {
  const match = /^\/contact(?:\.html)?\/?(\?.*)?$/.exec(url);
  return match ? '/about' + (match[1] || '') : null;
}
export const isRetiredPublicPath = path => /^\/(?:insights|work)(?:\.html)?(?:\/|\?|$)/.test(path);
export function heroImagePath(path) {
  const normalized = normalizePath(path);
  const reusedImage = { '/apps': '/software-solutions', '/blog': '/' }[normalized];
  const source = reusedImage ?? (heroRoutes.includes(normalized) ? normalized : heroRoutes.includes(`/${normalized.split('/')[1]}`) ? `/${normalized.split('/')[1]}` : '/');
  return `/social/${source === '/' ? 'home' : source.slice(1).replaceAll('/', '-')}-hero.jpg`;
}
/**
 * @param {string} path
 * @param {{origin?: string, item?: {title?: string, summary?: string, status?: string}, found?: boolean}} options
 */
export function getPageMetadata(path, { origin, item, found = Object.hasOwn(catalog, normalizePath(path)) || item?.status === 'published' } = {}) {
  const normalized = normalizePath(path);
  const siteOrigin = new URL(origin || DEFAULT_SITE_ORIGIN).origin;
  const published = item?.status === 'published' ? item : undefined;
  const title = `${found ? published?.title || catalog[normalized] || 'Evolvelabx' : 'Page not found'} | EVOLVELABX`;
  const description = found ? published?.summary || descriptions[normalized] || descriptions[`/${normalized.split('/')[1]}`] || descriptions['/'] : 'This page could not be found. Explore Evolvelabx services or contact the team to find the right next step.';
  return {
    path: normalized, origin: siteOrigin, title, description,
    url: new URL(normalized, siteOrigin).href,
    image: new URL(heroImagePath(found ? normalized : '/'), siteOrigin).href,
    imageAlt: `Evolvelabx ${normalized === '/' ? 'homepage' : published?.title || catalog[normalized] || 'website'} hero screenshot`,
    type: 'website',
    robots: normalized === '/admin' ? 'noindex, nofollow' : !found || draftPolicyPaths.has(normalized) ? 'noindex, follow' : 'index, follow'
  };
}
export const escapeHtml = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function renderMetadataHead(meta) {
  const tag = (key, value, property = false) => `<meta ${property ? 'property' : 'name'}="${key}" content="${escapeHtml(value)}" data-site-meta />`;
  const graph = [
    { '@type':'Organization', '@id':`${meta.origin}/#organization`, name:'EVOLVELABX', url:`${meta.origin}/`, logo:new URL('/brand/evolve-on-light.webp', meta.origin).href },
    { '@type':'WebSite', '@id':`${meta.origin}/#website`, name:'EVOLVELABX', url:`${meta.origin}/`, publisher:{'@id':`${meta.origin}/#organization`} }
  ];
  if(meta.path !== '/' && !meta.robots.startsWith('noindex')) graph.push({
    '@type':'BreadcrumbList', itemListElement:[
      { '@type':'ListItem', position:1, name:'Home', item:`${meta.origin}/` },
      { '@type':'ListItem', position:2, name:meta.title.replace(' | EVOLVELABX',''), item:meta.url }
    ]
  });
  return [
    `<title data-site-meta>${escapeHtml(meta.title)}</title>`,
    tag('description',meta.description), tag('robots',meta.robots), tag('site-origin',meta.origin),
    `<link rel="canonical" href="${escapeHtml(meta.url)}" data-site-meta />`,
    ...[['title',meta.title],['description',meta.description],['type',meta.type],['url',meta.url],['site_name','EVOLVELABX'],['locale','en_GB'],['image',meta.image],['image:type','image/jpeg'],['image:width','1200'],['image:height','630'],['image:alt',meta.imageAlt]].map(([key,value])=>tag(`og:${key}`,value,true)),
    ...[['card','summary_large_image'],['title',meta.title],['description',meta.description],['image',meta.image],['image:alt',meta.imageAlt]].map(([key,value])=>tag(`twitter:${key}`,value)),
    `<script type="application/ld+json" data-site-meta>${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>`
  ].join('\n');
}
export function injectMetadata(html, meta) {
  return html.replace(/<!-- site-meta:start -->[\s\S]*?<!-- site-meta:end -->/, `<!-- site-meta:start -->\n${renderMetadataHead(meta)}\n<!-- site-meta:end -->`);
}
