import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../server/app.mjs';

test('clients can manage their own profile, email preferences, password and sessions', async t => {
  const sent = [];
  const { app, db, deliverPortalNotifications } = createApp({
    database: ':memory:', adminToken: 'account-test-staff', production: false, cloudflare: {},
    portalNotifications: {
      publicOrigin: 'https://portal.example.org',
      destination: 'https://delivery.example.org/notifications',
      request: async (_url, options) => {
        sent.push(JSON.parse(options.body));
        return new Response(null, { status: 204 });
      },
    },
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); db.close(); });
  const root = 'http://127.0.0.1:' + server.address().port;

  async function request(path, body, session, staff = false) {
    const response = await fetch(root + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(staff ? { Authorization: 'Bearer account-test-staff' } : {}),
        ...(session ? { Cookie: session } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    return {
      status: response.status, data: await response.json().catch(() => null),
      session: response.headers.get('set-cookie')?.split(';')[0],
    };
  }
  const staff = body => request('/api/admin/portal/actions', body, undefined, true);
  const account = '/api/portal/account';
  const email = 'client@example.org';
  const password = 'Initial account password';
  const orgId = (await staff({ action: 'create_organization', name: 'Account workspace' })).data.organization.id;
  const invite = (await staff({ action: 'invite_user', orgId, name: 'Amina Client', email, role: 'admin' })).data.token;
  const primary = (await request('/api/portal/invite/accept', { token: invite, password })).session;
  const other = (await request('/api/portal/login', { email, password })).session;
  const outsiderInvite = (await staff({ action: 'invite_user', orgId, name: 'Another client', email: 'other@example.org', role: 'member' })).data.token;
  const outsider = await request('/api/portal/invite/accept', { token: outsiderInvite, password });
  assert.ok(primary && other && outsider.session);

  assert.equal((await request(account)).status, 401);
  const settings = await request(account, undefined, primary);
  assert.equal(settings.status, 200);
  assert.deepEqual(settings.data.notifications, { projectUpdates: true, supportReplies: true });
  assert.equal(settings.data.sessions.otherCount, 1);
  assert.equal((await request(account + '/profile', { name: '  ' }, primary)).status, 400);
  const update = await request(account + '/profile', { name: 'Amina Okafor', email: 'changed@example.org', userId: outsider.data.user.id }, primary);
  assert.deepEqual(update.data.user, { ...settings.data.user, name: 'Amina Okafor' });
  assert.equal((await request(account, undefined, outsider.session)).data.user.name, 'Another client');

  const projectId = (await staff({ action: 'create_project', orgId, name: 'Account delivery' })).data.project.id;
  const ticket = await request('/api/portal/actions', { action: 'create_bug', orgId, projectId,
    title: 'Export issue', description: 'Export fails.', impact: 'Team cannot export.' }, primary);
  assert.equal(ticket.status, 201);
  assert.equal((await staff({ action: 'reply_ticket', orgId, ticketId: ticket.data.ticket.id, message: 'We are checking.' })).status, 200);
  assert.equal((await request(account + '/notifications', { projectUpdates: true, supportReplies: 'false' }, primary)).status, 400);
  const preferences = await request(account + '/notifications', { projectUpdates: true, supportReplies: false }, primary);
  assert.deepEqual(preferences.data.notifications, { projectUpdates: true, supportReplies: false });
  await deliverPortalNotifications();
  assert.deepEqual(sent.map(message => message.subject), ['Evolve received your request']);

  const revoke = await request(account + '/sessions/revoke-others', {}, primary);
  assert.equal(revoke.data.sessions.otherCount, 0);
  assert.equal((await request(account, undefined, other)).status, 401);
  assert.equal((await request(account, undefined, outsider.session)).status, 200);

  const nextPassword = 'Updated account password';
  assert.equal((await request(account + '/password', { currentPassword: 'Incorrect password', newPassword: nextPassword }, primary)).status, 400);
  const previousSession = (await request('/api/portal/login', { email, password })).session;
  const changed = await request(account + '/password', { currentPassword: password, newPassword: nextPassword }, primary);
  assert.equal(changed.status, 200);
  assert.ok(changed.session && changed.session !== primary);
  assert.equal((await request(account, undefined, primary)).status, 401);
  assert.equal((await request(account, undefined, previousSession)).status, 401);
  assert.equal((await request(account, undefined, changed.session)).status, 200);
  assert.equal((await request('/api/portal/login', { email, password })).status, 401);
  assert.equal((await request('/api/portal/login', { email, password: nextPassword })).status, 200);
});
