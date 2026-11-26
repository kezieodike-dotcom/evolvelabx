import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
test('static hosting receives route-specific metadata without running the Node server', () => {
  const home = readFileSync('dist/index.html', 'utf8');
  const service = readFileSync('dist/services/consulting.html', 'utf8');
  assert.match(home, /property="og:image" content="https:\/\/evolvelabx\.vercel\.app\/social\/home-hero\.jpg"/);
  assert.match(service, /property="og:url" content="https:\/\/evolvelabx\.vercel\.app\/services\/consulting"/);
  assert.match(service, /Technology consulting \| EVOLVELABX/);
  assert.match(readFileSync('dist/404.html', 'utf8'), /name="robots" content="noindex/);
  assert.match(readFileSync('dist/admin.html', 'utf8'), /name="robots" content="noindex/);
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
  assert.match(sitemap, /https:\/\/evolvelabx\.vercel\.app\/services\/training/);
  assert.doesNotMatch(sitemap, /\/(admin|insights|contact)/);
  for (const route of ['contact.html', 'insights.html', 'insights/start-with-the-workflow.html']) assert.equal(existsSync('dist/' + route), false);
  assert.match(readFileSync('dist/about.html', 'utf8'), /About &amp; contact Evolvelabx/);
});
