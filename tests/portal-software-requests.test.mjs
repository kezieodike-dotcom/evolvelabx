import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.mjs';

const sessionCookie = res => res.headers.get('set-cookie')?.split(';', 1)[0];

test('a verified applicant can commission a project and follow a versioned proposal through kickoff', async t => {
  const delivered = [];
  let failReceipts = true;
  const { app, db, deliverPortalNotifications } = createApp({
    database: ':memory:', adminToken: 'software-intake-admin', editorToken: 'software-intake-editor',
    production: false, softwareRequests: true,
    portalNotifications: {
      publicOrigin: 'https://portal.example.org', destination: 'https://mail.example.org',
      inviteKey: Buffer.alloc(32, 7).toString('base64url'),
      request: async (_url, options) => {
        const message = JSON.parse(options.body);
        delivered.push(message);
        return new Response(null, { status: failReceipts && /received your software brief/.test(message.subject) ? 400 : 204 });
      },
    },
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); db.close(); });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const call = async (path, { body, cookie, token } = {}) => {
    const response = await fetch(origin + '/api/' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { ...(token && { Authorization: 'Bearer ' + token }), ...(cookie && { Cookie: cookie }), ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { response, json: await response.json(), cookie: sessionCookie(response) };
  };
  const admin = (path, body) => call('admin/portal/software-requests' + path, { body, token: 'software-intake-admin' });
  async function register(email) {
    const sent = await call('portal/onboarding/email', { body: { email, purpose: 'register' } });
    assert.equal(sent.response.status, 202);
    await deliverPortalNotifications();
    const message = delivered.findLast(entry => entry.to === email);
    const link = new URL(message.text.trim().split('\n').at(-1));
    const token = new URLSearchParams(link.hash.slice(1)).get('token');
    const setup = { token, purpose: 'register', name: 'Ayo Client', password: 'Evolve workshop 2026' };
    const completed = await call('portal/onboarding/complete', { body: setup });
    assert.equal(completed.response.status, 201);
    assert.equal((await call('portal/onboarding/complete', { body: setup })).response.status, 400);
    return completed.cookie;
  }
  const cookie = await register('owner@example.org');
  const outsider = await register('outsider@example.org');
  assert.deepEqual((await call('portal/session', { cookie })).json.organizations, []);
  const submitter = (suffix = '', body) => call('portal/software-requests' + suffix, { cookie, body });

  const draftBody = { draftKey: 'warehouse-intake-a', step: 2, brief: { organizationName: 'Baobab Trading', title: 'Warehouse platform' } };
  const draft = await submitter('', draftBody);
  assert.equal(draft.response.status, 201);
  const id = '/' + draft.json.request.id;
  assert.equal((await submitter('', draftBody)).json.request.id, draft.json.request.id);
  assert.deepEqual((await admin('')).json.requests, []);
  assert.equal((await call('portal/software-requests' + id, { cookie: outsider })).response.status, 404);
  assert.equal((await submitter(id, { action: 'submit', version: 1, privacyAccepted: true })).response.status, 400);
  const brief = { ...draftBody.brief, problem: 'Inventory is reconciled by hand.', users: 'Warehouse supervisors', priority: 'Automate stock reconciliation' };
  const saved = await submitter(id, { action: 'save', brief, step: 4, version: 1 });
  const submission = { action: 'submit', version: saved.json.request.version, privacyAccepted: true };
  const submitted = await submitter(id, submission);
  assert.equal(submitted.json.request.status, 'submitted');
  assert.equal((await submitter(id, submission)).json.request.reference, submitted.json.request.reference);
  assert.equal((await admin('')).json.requests.length, 1);
  await deliverPortalNotifications();
  assert.equal((await admin('')).json.email.failed, 1);
  failReceipts = false;
  assert.equal((await admin('/email/retry', {})).json.queued, 1);
  await deliverPortalNotifications();
  assert.equal((await admin('')).json.email.failed, 0);
  assert.equal((await call('admin/portal/software-requests', { token: 'software-intake-editor' })).response.status, 403);

  const claim = await admin(id, { action: 'assign', version: submitted.json.request.version, owner: 'Commercial team', followUp: '2027-02-04' });
  const note = await admin(id, { action: 'note', version: claim.json.request.version, message: 'Internal scoping note' });
  const question = await admin(id, { action: 'ask', version: note.json.request.version, message: 'What system holds inventory?' });
  assert.equal(question.json.request.status, 'needs_input');
  assert.doesNotMatch(JSON.stringify((await submitter(id)).json), /Internal scoping note/);
  const answer = await submitter(id, { action: 'reply', version: question.json.request.version, message: 'A shared workbook.' });
  assert.equal(answer.json.request.status, 'reviewing');
  const proposal = { kind: 'Build', scope: 'Stock reconciliation and reporting', assumptions: 'CSV import', timing: 'Six weeks', terms: 'See signed proposal' };
  const first = await admin(id, { action: 'proposal', version: answer.json.request.version, proposal });
  const second = await admin(id, { action: 'proposal', version: first.json.request.version, proposal: { ...proposal, scope: 'Add exports' } });
  assert.equal((await submitter(id, { action: 'proceed', version: second.json.request.version, proposalRevision: 1 })).response.status, 409);
  const proceeded = await submitter(id, { action: 'proceed', version: second.json.request.version, proposalRevision: 2 });
  assert.equal(proceeded.json.request.status, 'kickoff');
  const start = { action: 'kickoff', version: proceeded.json.request.version, proposalRevision: 2, agreement: 'EV-001', deliveryLead: 'Evolve Delivery', milestone: 'Discovery', confirmAuthority: true };
  assert.equal((await admin(id, { ...start, confirmAuthority: false })).response.status, 400);
  assert.equal(db.prepare('SELECT count(*) AS count FROM portal_projects').get().count, 0);
  const [one, two] = await Promise.all([admin(id, start), admin(id, start)]);
  assert.equal(one.json.request.status, 'started');
  assert.equal(one.json.request.projectId, two.json.request.projectId);
  assert.equal(db.prepare('SELECT count(*) AS count FROM portal_projects').get().count, 1);
  const workspace = await call('portal/workspace?orgId=' + one.json.request.orgId, { cookie });
  assert.equal(workspace.json.projects[0].milestones[0].title, 'Discovery');
  assert.equal((await call('portal/workspace?orgId=' + one.json.request.orgId, { cookie: outsider })).response.status, 403);
  assert.equal((await call('portal/software-requests', { cookie: outsider, body: {
    orgId: one.json.request.orgId, draftKey: 'other-workspace-a', step: 2, brief,
  } })).response.status, 403);
  const existing = await submitter('', { orgId: one.json.request.orgId, draftKey: 'follow-on-brief-a', step: 2, brief });
  assert.equal(existing.response.status, 201);
  assert.equal(existing.json.request.organizationName, 'Baobab Trading');
  await deliverPortalNotifications();
  assert.ok(delivered.some(mail => mail.to === 'owner@example.org' && mail.text.includes('/portal/requests/')));
  assert.equal((await call('portal/onboarding/email', { body: { email: 'owner@example.org', purpose: 'recover' } })).response.status, 202);
  await deliverPortalNotifications();
  const resetLink = new URL(delivered.findLast(mail => mail.subject.includes('Reset')).text.trim().split('\n').at(-1));
  const resetToken = new URLSearchParams(resetLink.hash.slice(1)).get('token');
  assert.equal((await call('portal/onboarding/complete', { body: { token: resetToken, purpose: 'register', name: 'Ayo Client', password: 'Other password 2026' } })).response.status, 400);
  const reset = await call('portal/onboarding/complete', { body: { token: resetToken, purpose: 'recover', password: 'Other password 2026' } });
  assert.equal(reset.response.status, 201);
  assert.equal((await call('portal/session', { cookie })).response.status, 401);
  assert.equal((await call('portal/session', { cookie: reset.cookie })).json.organizations[0].id, one.json.request.orgId);
});
