import { escapeHtml } from './metadata.mjs';
import { businessAddress, complaintUrl, legalPages, operator, privacyPhone, policyVersion, privacyEmail, privacyMailto } from './legal.mjs';

export function legalArticle(path) {
  const page = legalPages[path];
  const emailSubject = path === '/accessibility' ? 'Evolvelabx accessibility feedback' : 'Evolvelabx website enquiry';
  const href = path === '/privacy' || path === '/legal' ? privacyMailto : `mailto:${privacyEmail}?subject=${encodeURIComponent(emailSubject)}`;
  const directory = Object.entries(legalPages).filter(([route]) => route !== '/legal').map(([route, policy]) =>
    `<li><a href="${route}">${escapeHtml(policy.title)}</a><p>${escapeHtml(policy.summary)}</p></li>`).join('');
  const sections = page.sections.map(([heading, text]) =>
    `<section><h2>${escapeHtml(heading)}</h2><p>${escapeHtml(text)}</p></section>`).join('');
  return `<article class="container legal-page public-policy">
    ${path === '/legal' ? '' : '<a href="/legal">Legal &amp; privacy</a>'}
    <h1>${escapeHtml(page.title)}</h1><p>${escapeHtml(page.summary)}</p>
    <small>Last updated <time datetime="${policyVersion}">4 December 2026</time></small>
    ${path === '/legal' ? `<ul class="policy-directory">${directory}</ul>` : sections}
    ${path === '/privacy' ? `<p><a href="${complaintUrl}">Lodge a complaint with the Nigeria Data Protection Commission</a></p><p><a href="/cookies">Read about cookies and browser storage</a></p>` : ''}
    <h2>${path === '/privacy' ? 'Make a privacy request' : 'Contact Evolvelabx'}</h2>
    <p>${operator}<br />${businessAddress}<br /><a href="tel:${privacyPhone}">+234 816 940 0427</a></p>
    <p>Email <a href="${escapeHtml(href)}">${escapeHtml(privacyEmail)}</a>${path === '/privacy' ? ' with your question or the right you want to exercise' : ''}.</p>
  </article>`;
}

export function injectLegalContent(html, path) {
  if (!Object.hasOwn(legalPages, path)) return html;
  return html.replace('<div id="root"></div>', () => `<div id="root"><main id="main-content">${legalArticle(path)}</main></div>`);
}
