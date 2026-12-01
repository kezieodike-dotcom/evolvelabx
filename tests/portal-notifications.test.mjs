import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { createPortalNotifications } from '../server/portal-notifications.mjs';

test('delivery is durable, idempotent and rechecks membership before sending', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const directory = new Map([['one', 'owner@example.org'], ['two', 'member@example.org']]);
  const sent = [];
  let clock = 1000;
  let status = 503;
  const notifications = createPortalNotifications(db, {
    destination: 'https://delivered.example.org/internal/notifications',
    publicOrigin: 'https://portal.example.org',
    getRecipient: (_organization, user) => directory.get(user),
    now: () => clock,
    request: async (url, options) => {
      sent.push({ url, key: options.headers['Idempotency-Key'], body: JSON.parse(options.body) });
      return new Response(null, { status });
    },
  });
  const event = { organizationId: 'pilot', userId: 'one', key: 'reply:123', kind: 'ticket_reply', path: '/portal/tickets/EVX-1' };
  notifications.enqueue(event);
  notifications.enqueue(event);
  notifications.enqueue({ ...event, userId: 'two' });
  directory.delete('two');
  await notifications.deliver();
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].body, {
    to: 'owner@example.org', subject: 'New reply from Evolve', text: 'Open the client portal to read the reply.\n\nhttps://portal.example.org/portal/tickets/EVX-1',
  });
  assert.deepEqual(notifications.counts('pilot'), { pending: 1, failed: 0, handedOff: 0 });
  status = 204;
  clock += 120_000;
  await notifications.deliver();
  assert.equal(sent.length, 2);
  assert.equal(sent[0].key, sent[1].key);
  assert.deepEqual(notifications.counts('pilot'), { pending: 0, failed: 0, handedOff: 1 });
});

test('pending invitation email stores an encrypted claim and only hands off active invites', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const sent = [];
  const liveToken = randomBytes(32).toString('base64url');
  const expiredToken = randomBytes(32).toString('base64url');
  const email = 'recipient@example.org';
  const notifications = createPortalNotifications(db, {
    destination: 'https://delivered.example.org/notifications',
    publicOrigin: 'https://portal.example.org',
    inviteKey: randomBytes(32).toString('base64url'),
    isInvitationActive: (org, token, recipient) => org === 'pilot' && token === liveToken && recipient === email,
    request: async (_url, options) => {
      sent.push(JSON.parse(options.body));
      return new Response(null, { status: 204 });
    },
  });
  assert.equal(notifications.enqueueInvitation({ organizationId: 'pilot', email, token: liveToken }), true);
  assert.equal(notifications.enqueueInvitation({ organizationId: 'pilot', email, token: expiredToken }), true);
  const stored = JSON.stringify(db.prepare('SELECT * FROM portal_notification_outbox').all());
  assert.ok(!stored.includes(liveToken));
  assert.ok(!stored.includes(email));
  await notifications.deliver();
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, email);
  assert.ok(sent[0].text.endsWith(`https://portal.example.org/portal/invite#token=${liveToken}`));
  assert.equal(db.prepare("SELECT count(*) AS value FROM portal_notification_outbox WHERE invite_envelope<>''").get().value, 0);
});
