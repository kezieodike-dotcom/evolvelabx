import { injectLegalContent } from '../shared/legal-html.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { DEFAULT_SITE_ORIGIN, catalog, escapeHtml, getPageMetadata, injectMetadata, isWorkspacePath } from '../shared/metadata.mjs';

import { injectBlogContent } from '../shared/blog-html.mjs';
import { injectResourceContent } from '../shared/resource-html.mjs';
import { injectSitemapContent } from '../shared/sitemap-html.mjs';

const origin = process.env.APP_URL || DEFAULT_SITE_ORIGIN;
const template = await readFile(resolve('dist/index.html'), 'utf8');
for (const route of [...Object.keys(catalog), '/404']) {
  const target = resolve('dist', route === '/' ? 'index.html' : `${route.slice(1)}.html`);
  await mkdir(dirname(target), { recursive: true });
  const html = injectMetadata(template, getPageMetadata(route, { origin, found: route !== '/404' }));
  await writeFile(target, injectLegalContent(injectSitemapContent(injectResourceContent(injectBlogContent(html, route), route), route), route));
}
const profile = resolve('dist/company-profile.html');
await writeFile(profile, injectMetadata(await readFile(profile, 'utf8'), getPageMetadata('/company-profile.html', { origin })));
const routes = Object.keys(catalog).filter(route => !isWorkspacePath(route));
await writeFile(resolve('dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(route=>`<url><loc>${escapeHtml(new URL(route,origin).href)}</loc></url>`).join('')}</urlset>\n`);
await writeFile(resolve('dist/robots.txt'), `User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${new URL('/sitemap.xml',origin).href}\n`);
console.log(`Exported ${Object.keys(catalog).length} route heads, a 404 page, sitemap and robots for ${origin}.`);
