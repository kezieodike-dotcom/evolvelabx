import { catalog, escapeHtml, normalizePath } from './metadata.mjs';
import { getSitemapEntries, getSitemapSections, sitemapIntro, sitemapPath } from './sitemap.mjs';

/** @param {string} html @param {string} value @param {Map<string, string>} [entries] */
export function injectSitemapContent(html, value, entries) {
  if (normalizePath(value) !== sitemapPath) return html;
  const sections = getSitemapSections(entries ?? getSitemapEntries(catalog)).map(section => `
    <section id="${section.id}" aria-labelledby="${section.id}-title">
      <h2 id="${section.id}-title">${escapeHtml(section.title)}</h2>
      <div class="sitemap-group-grid">
        ${section.groups.map(group => `<div class="sitemap-group"><h3>${escapeHtml(group.title)}</h3>
          <ul>${group.links.map(link => `<li><a href="${escapeHtml(link.path)}">${escapeHtml(link.title)}</a></li>`).join('')}</ul></div>`).join('')}
      </div>
    </section>`).join('');
  return html.replace('<div id="root"></div>', () => `<div id="root"><main id="main-content" class="section container sitemap-directory">
    <h1>Sitemap</h1><p>${escapeHtml(sitemapIntro)}</p>${sections}</main></div>`);
}
