import { escapeHtml, normalizePath } from './metadata.mjs';
import { resourceBlocks, resourceDownload, resourceLibraryIntro, resourcePath, resourcesPath, starterResources } from './resources.mjs';

export function injectResourceContent(html, value, { resources = starterResources } = {}) {
  const path = normalizePath(value);
  let main;
  if (path === resourcesPath) {
    const links = resources.map(resource => `<li><a href="${escapeHtml(resourcePath(resource.slug))}">${escapeHtml(resource.title)}</a><p>${escapeHtml(resource.summary)}</p></li>`);
    main = `<h1>Free resource library</h1><p>${escapeHtml(resourceLibraryIntro)}</p><ul>${links.join('')}</ul>`;
  } else {
    const resource = resources.find(item => resourcePath(item.slug) === path);
    if (!resource) return html;
    const sections = resourceBlocks(resource.body).map(block => {
      if (block.type === 'list') return `<ul>${block.items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
      const tag = { heading: 'h2', subheading: 'h3', paragraph: 'p' }[block.type];
      return `<${tag}>${escapeHtml(block.text)}</${tag}>`;
    });
    main = `<article>
      <p><a href="${resourcesPath}">All resources</a></p>
      <h1>${escapeHtml(resource.title)}</h1><p>${escapeHtml(resource.summary)}</p>
      <a href="${escapeHtml(resourceDownload(resource))}" download="${escapeHtml(resource.slug)}.txt">Download as text</a>
      ${sections.join('')}
    </article>`;
  }
  return html.replace('<div id="root"></div>', () => `<div id="root"><main id="main-content" class="section container">${main}</main></div>`);
}
