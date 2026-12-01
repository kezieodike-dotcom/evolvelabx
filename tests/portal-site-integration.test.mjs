import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { createApp } from '../server/app.mjs';

test('client referral is public and attributes only a valid submitted enquiry', async t => {
  const { app, db } = createApp({ database: ':memory:', adminToken: 'test-admin', editorToken: 'test-editor' });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const get = (path, headers) => fetch(origin + path, { headers });
  const post = (path, body, token) => fetch(origin + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });
  const staff = { Authorization: 'Bearer test-admin' };
  const createOrganisation = await post('/api/admin/portal/actions', { action: 'create_organization', name: 'Referral pilot' }, 'test-admin');
  assert.equal(createOrganisation.status, 201);
  const { organization: { id, referralCode } } = await createOrganisation.json();
  assert.equal((await get('/api/admin/portal/workspace', { Authorization: 'Bearer test-editor' })).status, 403);

  const publicPage = await get(`/refer/${referralCode}`);
  assert.equal(publicPage.status, 200);
  assert.equal(publicPage.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(publicPage.headers.get('set-cookie'), null);
  assert.doesNotMatch(await publicPage.text(), /Referral pilot/);
  assert.deepEqual(await (await get('/api/admin/leads', staff)).json(), []);

  const enquiry = {
    name: 'Test Buyer', email: 'buyer@example.org', company: 'Example Ltd', country: 'Nigeria', interest: 'software',
    message: 'We need a client portal for our operations team.', consent: true, requestId: 'reference-enquiry-1',
    referralCode,
  };
  assert.equal((await post('/api/leads', { ...enquiry, consent: false })).status, 400);
  assert.equal((await post('/api/leads', enquiry)).status, 201);
  assert.equal((await post('/api/leads', enquiry)).status, 200);
  assert.equal((await post('/api/leads', { ...enquiry, email: 'second@example.org', referralCode: 'no-such-code', requestId: 'reference-enquiry-2' })).status, 201);
  const leads = await (await get('/api/admin/leads', staff)).json();
  assert.equal(leads.length, 2);
  const referred = leads.find(lead => lead.email === enquiry.email);
  assert.equal(referred.referralOrganizationId, id);
  assert.equal(referred.owner, 'commercial');
  assert.equal(referred.referralCode, undefined);
  assert.equal(leads.find(lead => lead.email === 'second@example.org').referralOrganizationId, undefined);
});

test('portal deep links are private HTML and portal API requires a session', async t => {
  const { app, db } = createApp({ database: ':memory:', production: true });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const page = await fetch(origin + '/portal/projects/example');
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('cache-control'), 'no-store');
  assert.equal(page.headers.get('x-robots-tag'), 'noindex');
  assert.match(await page.text(), /Client portal \| EVOLVELABX/);
  const sitemap = await fetch(origin + '/sitemap.xml').then(response => response.text());
  assert.doesNotMatch(sitemap, /\/(portal|refer)<\/loc>/);
  assert.equal((await fetch(origin + '/api/portal/workspace?orgId=example')).status, 401);
  assert.equal((await fetch(origin + '/api/portal/demo', { method: 'POST' })).status, 404);
});

test('a client and authorised staff can retrieve an attachment without making it public', async t => {
  const { app, db } = createApp({ database: ':memory:', adminToken: 'test-admin' });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const staff = { Authorization: 'Bearer test-admin' };
  async function post(path, body, headers = {}, status = 201) {
    const response = await fetch(origin + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
    });
    assert.equal(response.status, status, `${path}: ${await response.clone().text()}`);
    return response;
  }
  const staffAction = (body, status) => post('/api/admin/portal/actions', body, staff, status);
  const { organization: { id: orgId } } = await staffAction({ action: 'create_organization', name: 'Files pilot' }).then(item => item.json());
  const { token } = await staffAction({ action: 'invite_user', orgId, name: 'Client administrator', email: 'file-owner@example.org', role: 'admin' }).then(item => item.json());
  const invite = await post('/api/portal/invite/accept', { token, password: 'a-unique-passphrase-4' });
  const client = { Cookie: invite.headers.get('set-cookie').split(';', 1)[0] };
  const { project } = await staffAction({ action: 'create_project', orgId, name: 'Sample project' }).then(item => item.json());
  const { ticket } = await post('/api/portal/actions', {
    action: 'create_bug', orgId, projectId: project.id, title: 'Export issue', description: 'Export fails for the current month.', impact: 'Payroll analyst blocked.',
    affectedSystem: 'Payroll', affectedFeature: 'Payroll export', requestId: 'attachment-fixture-bug',
  }, client).then(item => item.json());
  const relative = `/portal/files/${orgId}/ticket/${ticket.id}`;
  const bytes = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#087443' } }).png().toBuffer();
  const write = await fetch(`${origin}/api${relative}?filename=evidence.png`, {
    method: 'POST', headers: { ...client, 'Content-Type': 'image/png' }, body: bytes,
  });
  assert.equal(write.status, 201, await write.clone().text());
  const { attachment } = await write.json();
  const resource = `${relative}/${attachment.id}`;
  assert.equal((await fetch(origin + '/api' + resource)).status, 401);
  const file = await fetch(origin + '/api/admin' + resource, { headers: staff });
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('cache-control'), 'no-store');
  assert.equal(file.headers.get('content-type'), 'image/webp');
  const list = await fetch(origin + '/api' + relative, { headers: client }).then(item => item.json());
  assert.deepEqual(list.files.map(item => item.filename), ['evidence.webp']);
});

test('staff invitations can be handed to a configured email adapter', async t => {
  const jobs = [];
  const { app, db, deliverPortalNotifications } = createApp({
    database: ':memory:',
    adminToken: 'test-admin',
    portalNotifications: {
      publicOrigin: 'https://evolve.example.org',
      destination: 'https://mail.example.org/transactional',
      inviteKey: randomBytes(32).toString('base64url'),
      request: async (_url, options) => {
        jobs.push(JSON.parse(options.body));
        return new Response(null, { status: 204 });
      },
    },
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
  });
  async function staffAction(payload) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/admin/portal/actions`, {
      method: 'POST', headers: { Authorization: 'Bearer test-admin', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(response.status, 201);
    return response.json();
  }
  const { organization } = await staffAction({ action: 'create_organization', name: 'Invitation delivery pilot' });
  const email = 'invitation@example.org';
  const invitation = await staffAction({ action: 'invite_user', orgId: organization.id, email, name: 'Pilot client', role: 'admin' });
  assert.equal(invitation.queued, true);
  await deliverPortalNotifications();
  await deliverPortalNotifications();
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].to, email);
  assert.equal(jobs[0].text.split('\n').at(-1), 'https://evolve.example.org/portal/invite#token=' + invitation.token);
});
