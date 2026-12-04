import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { projectPlans } from '../shared/project-plans.mjs';
import { projects } from '../shared/projects.mjs';
test('static hosting receives route-specific metadata without running the Node server', () => {
  const home = readFileSync('dist/index.html', 'utf8');
  const service = readFileSync('dist/services/consulting.html', 'utf8');
  assert.match(home, /property="og:image" content="https:\/\/evolvelabx\.vercel\.app\/social\/cards\/home\.jpg"/);
  assert.match(service, /property="og:url" content="https:\/\/evolvelabx\.vercel\.app\/services\/consulting"/);
  assert.match(service, /Technology consulting \| EVOLVELABX/);
  assert.match(readFileSync('dist/404.html', 'utf8'), /name="robots" content="noindex/);
  assert.match(readFileSync('dist/admin.html', 'utf8'), /name="robots" content="noindex/);
  const sitemap = readFileSync('dist/sitemap.xml', 'utf8');
  const directory = readFileSync('dist/sitemap.html', 'utf8');
  assert.match(sitemap, /https:\/\/evolvelabx\.vercel\.app\/sitemap<\/loc>/);
  for (const path of ['legal', 'privacy', 'terms', 'cookies', 'accessibility']) {
    assert.ok(sitemap.includes('/' + path + '</loc>'));
    assert.ok(directory.includes('href="/' + path + '"'));
    const policy = readFileSync('dist/' + path + '.html', 'utf8');
    assert.match(policy, /75 Sijuola Street, Okota, Lagos, Nigeria/);
    assert.match(policy, /href="tel:\+2348169400427"/);
    assert.doesNotMatch(policy, /pending company|draft terms|draft notice/i);
  }
  assert.match(directory, /<h1>Sitemap<\/h1>/);
  assert.match(directory, /href="\/apps\/banking">Fintech and mobile banking app development<\/a>/);
  assert.match(directory, /href="\/projects\/hotel">Custom hotel management software<\/a>/);
  assert.doesNotMatch(directory, /href="\/(?:admin|portal|refer)"/);
  assert.match(readFileSync('dist/apps/banking.html', 'utf8'), /Fintech and mobile banking app development \| EVOLVELABX/);
  assert.match(readFileSync('dist/projects/hotel.html', 'utf8'), /Custom hotel management software \| EVOLVELABX/);
  assert.match(sitemap, /https:\/\/evolvelabx\.vercel\.app\/services\/training/);
  assert.doesNotMatch(sitemap, /\/(admin|insights|contact)/);
  for (const route of ['contact.html', 'insights.html', 'insights/start-with-the-workflow.html']) assert.equal(existsSync('dist/' + route), false);
  assert.match(readFileSync('dist/about.html', 'utf8'), /About &amp; contact Evolvelabx/);
});

test('every catalog project ships its own build plan, PDF proposal, and workflow screen', () => {
  assert.deepEqual(Object.keys(projectPlans).sort(), projects.map(project => project.id).sort());
  for (const { id } of projects) {
    const plan = projectPlans[id];
    assert.equal(plan.systems.length, 3, id);
    assert.ok(plan.pilot && plan.measure && plan.prepare, id);
    assert.equal(readFileSync(`dist/proposals/${id}-proposal.pdf`).subarray(0, 4).toString(), '%PDF', id);
    assert.equal(readFileSync(`dist/media/project-previews/${id}/workflow.webp`).subarray(8, 12).toString(), 'WEBP', id);
  }
});
