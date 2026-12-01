import { renderBlogBody } from './blog-format.mjs';
import { blogPath, blogPosts, blogPresentation } from './blog.mjs';
import { escapeHtml, normalizePath } from './metadata.mjs';

export function injectBlogContent(html, value, { post, posts = blogPosts } = {}) {
  const path = normalizePath(value);
  let main;
  if (path === '/blog') {
    main = `<main id="main-content" class="section container">
      <h1>Blog</h1><p>Practical guides on websites, AI, and software for your team.</p>
      <ul>${posts.map(item => `<li><a href="${escapeHtml(blogPath(item.slug))}">${escapeHtml(item.title)}</a><p>${escapeHtml(item.summary)}</p></li>`).join('')}</ul>
    </main>`;
  } else {
    const article = post ?? blogPosts.find(item => blogPath(item.slug) === path);
    if (!article || blogPath(article.slug) !== path) return html;
    const { photo, related } = blogPresentation(article.slug);
    main = `<main id="main-content" class="section container">
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog">Blog</a></nav>
      <article><h1>${escapeHtml(article.title)}</h1><p>${escapeHtml(article.summary)}</p>
        <p>By Evolvelabx</p><img src="${escapeHtml(article.fields?.coverImage || photo)}" alt="${escapeHtml(article.fields?.coverAlt || '')}" width="1200" height="630">
        ${renderBlogBody(article.body)}
        ${related ? `<p><a href="${escapeHtml(related.path)}">${escapeHtml(related.label)}</a></p>` : ''}
      </article>
    </main>`;
  }
  return html.replace('<div id="root"></div>', () => `<div id="root">${main}</div>`);
}
