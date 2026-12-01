import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';
import { createPortalAttachments } from '../server/portal-attachments.mjs';

test('images are normalised and scoped to their exact organisation and parent record', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const store = createPortalAttachments(db);
  const image = await sharp({ create: { width: 24, height: 12, channels: 3, background: '#087443' } }).png().toBuffer();
  const scope = { organizationId: 'org-one', entity: 'ticket', parentId: 'one' };
  const saved = await store.save(scope, image, 'image/png', 'Example Screenshot.png');
  assert.equal(saved.filename, 'Example Screenshot.webp');
  assert.equal(store.list(scope).length, 1);
  assert.equal(store.list({ ...scope, organizationId: 'org-two' }).length, 0);
  assert.equal(store.read({ ...scope, parentId: 'two' }, saved.id), undefined);
  const contents = store.read(scope, saved.id);
  assert.equal((await sharp(contents.bytes).metadata()).format, 'webp');
  assert.equal((await store.save(scope, image, 'image/png', 'Example Screenshot.png')).id, saved.id);
  await assert.rejects(() => store.save(scope, image, 'image/jpeg', 'image.jpg'), /Choose a PNG, JPEG, or WebP/);
  await assert.rejects(() => store.save(scope, Buffer.from('plain text'), 'image/png', 'image.png'), /Choose a PNG, JPEG, or WebP/);
});
