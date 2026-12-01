import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getPageMetadata } from '../shared/metadata.mjs';

test('private portal routes are titled and excluded from indexing', () => {
  for (const path of ['/portal', '/portal/projects', '/portal/projects/example', '/portal/invite']) {
    const metadata = getPageMetadata(path);
    assert.equal(metadata.title, 'Client portal | EVOLVELABX');
    assert.equal(metadata.robots, 'noindex, nofollow');
  }
});

test('a public referral has generic metadata and a canonical URL without a code', () => {
  const metadata = getPageMetadata('/refer/1111111111111111');
  assert.equal(metadata.title, 'Talk to Evolvelabx | EVOLVELABX');
  assert.equal(new URL(metadata.url).pathname, '/refer');
  assert.equal(metadata.robots, 'noindex, nofollow');
  assert.doesNotMatch(JSON.stringify(metadata), /1111111111111111/);
});
