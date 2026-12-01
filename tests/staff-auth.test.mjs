import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import { createApp } from '../server/app.mjs';

async function start(t, options) {
  const { app, db } = createApp({ database: ':memory:', adminToken: 'development-token', production: true, ...options });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
  });
  return (path, options) => fetch(`http://127.0.0.1:${server.address().port}${path}`, options);
}

test('Cloudflare staff sessions require a verified application token and a named staff role', async t => {
  const teamDomain = 'https://evolvelabx-test.cloudflareaccess.com';
  const adminOrigin = 'https://admin.example.com';
  const audience = 'staff-application';
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const keySet = createLocalJWKSet({ keys: [{ ...await exportJWK(publicKey), kid: 'test-key' }] });
  const request = await start(t, {
    cloudflare: {
      teamDomain, adminUrl: adminOrigin + '/admin', audience,
      adminEmails: 'admin@example.com,ops@example.com', editorEmails: 'editor@example.com', keySet,
    },
  });
  const token = (email, overrides = {}) => new SignJWT({
    iss: teamDomain, aud: [audience], sub: 'staff-id', type: 'app', email,
    exp: Math.floor(Date.now() / 1000) + 300, ...overrides,
  }).setProtectedHeader({ alg: 'RS256', kid: 'test-key' }).sign(privateKey);
  const headers = value => ({ 'Cf-Access-Jwt-Assertion': value });
  const path = '/api/admin/session';

  const config = await (await request('/api/staff-auth')).json();
  assert.equal(config.mode, 'cloudflare');
  assert.equal(config.signInUrl, adminOrigin + '/admin');
  assert.equal(config.signOutUrl, adminOrigin + '/cdn-cgi/access/logout');
  assert.equal((await request(path, { headers: { Authorization: 'Bearer development-token' } })).status, 401);

  const editor = await token('EDITOR@example.com');
  assert.deepEqual(await (await request(path, { headers: headers(editor) })).json(), { role: 'editor', email: 'editor@example.com' });
  assert.equal((await request('/api/admin/leads', { headers: headers(editor) })).status, 403);
  assert.equal((await request(path, { headers: headers(await token('visitor@example.com')) })).status, 403);
  assert.equal((await request(path, { headers: headers(await token('admin@example.com', { aud: ['another-app'] })) })).status, 401);
  assert.equal((await request(path, { headers: headers(await token('admin@example.com', { exp: 1 })) })).status, 401);

  const admin = await token('admin@example.com');
  const save = (value, origin) => request('/api/admin/content', {
    method: 'POST',
    headers: { ...headers(value), 'Content-Type': 'application/json', ...(origin && { Origin: origin }) },
    body: JSON.stringify({ slug: 'staff-test', title: 'Staff test', kind: 'solution', body: 'Details', status: 'published' }),
  });
  assert.equal((await save(admin)).status, 403);
  assert.equal((await save(editor, adminOrigin)).status, 403);
  assert.equal((await save(admin, adminOrigin)).status, 201);
  const revisions = await (await request('/api/admin/revisions/staff-test', { headers: headers(admin) })).json();
  assert.equal(revisions[0].actor, 'admin@example.com');
  const inbox = '/api/admin/notifications';
  const ops = await token('ops@example.com');
  assert.equal((await request(inbox, { headers: headers(editor) })).status, 403);
  const notices = await (await request(inbox, { headers: headers(admin) })).json();
  assert.equal(notices.unread, 1);
  assert.equal((await request(inbox + '/read', {
    method: 'POST',
    headers: { ...headers(admin), Origin: adminOrigin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: notices.items[0].id }),
  })).status, 200);
  assert.equal((await (await request(inbox, { headers: headers(admin) })).json()).unread, 0);
  assert.equal((await (await request(inbox, { headers: headers(ops) })).json()).unread, 1);
  const setRole = (email,role) => request('/api/admin/settings/access', {
    method:'POST', headers:{...headers(admin),Origin:adminOrigin,'Content-Type':'application/json'}, body:JSON.stringify({email,role}),
  });
  assert.equal((await setRole('ops@example.com','editor')).status,200);
  assert.equal((await request('/api/admin/leads',{headers:headers(ops)})).status,403);
  assert.equal((await setRole('ops@example.com','disabled')).status,200);
  assert.equal((await request(path,{headers:headers(ops)})).status,403);
  assert.equal((await setRole('admin@example.com','disabled')).status,400);
  assert.equal((await setRole('editor@example.com','admin')).status,400);
  assert.equal((await setRole('ops@example.com','admin')).status,200);
  assert.equal((await request('/api/admin/leads',{headers:headers(ops)})).status,200);

  const portalPath = '/api/admin/portal';
  const portalAction = (value, body) => request(portalPath + '/actions', {
    method: 'POST', headers: { ...headers(value), Origin: adminOrigin, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const primaryOrg = await (await portalAction(admin, { action: 'create_organization', name: 'Assigned client' })).json();
  const otherOrg = await (await portalAction(admin, { action: 'create_organization', name: 'Unassigned client' })).json();
  const orgId = primaryOrg.organization.id;
  const editorEmail = 'editor@example.com';
  assert.equal((await request(portalPath + '/workspace', { headers: headers(editor) })).status, 403);
  assert.equal((await portalAction(admin, { action: 'set_staff_access', orgId, email: editorEmail, role: 'finance' })).status, 200);
  assert.equal((await (await request(path, { headers: headers(editor) })).json()).portalAccess, true);
  const scoped = await (await request(portalPath + '/workspace?orgId=' + orgId, { headers: headers(editor) })).json();
  assert.equal(scoped.staffRole, 'finance');
  assert.deepEqual(scoped.organizations.map(org => org.name), ['Assigned client']);
  assert.equal(Object.hasOwn(scoped, 'tickets'), false);
  assert.equal((await request(portalPath + '/workspace?orgId=' + otherOrg.organization.id, { headers: headers(editor) })).status, 403);
  assert.equal((await portalAction(editor, { action: 'invite_user', orgId, name: 'Test', email: 'client@example.com' })).status, 403);
  assert.equal((await request(portalPath + '/export/' + orgId, { headers: headers(editor) })).status, 403);
  await portalAction(admin, { action: 'set_service_plan', orgId, active: false });
  for (const cleared of [false, true]) {
    const payment = await portalAction(editor, { action: 'verify_service_payment', orgId, paymentReference: 'signed-pilot', cleared });
    assert.equal(payment.status, 200);
    assert.equal((await payment.json()).servicePlan.active, cleared);
  }
  const assignedProject = (await (await portalAction(admin, { action: 'create_project', orgId, name: 'Assigned delivery' })).json()).project;
  const otherProject = (await (await portalAction(admin, { action: 'create_project', orgId, name: 'Other delivery' })).json()).project;
  assert.equal((await portalAction(admin, { action: 'set_staff_access', orgId, email: editorEmail, role: 'delivery', projectId: assignedProject.id })).status, 200);
  const delivery = await (await request(portalPath + '/workspace?orgId=' + orgId, { headers: headers(editor) })).json();
  assert.deepEqual(delivery.projects.map(project => project.id), [assignedProject.id]);
  assert.equal((await portalAction(editor, { action: 'publish_update', orgId, projectId: assignedProject.id, body: 'Ready for review.' })).status, 201);
  assert.equal((await portalAction(editor, { action: 'publish_update', orgId, projectId: otherProject.id, body: 'Outside assignment.' })).status, 403);
  assert.equal((await portalAction(admin, { action: 'set_staff_access', orgId, email: editorEmail, role: 'remove' })).status, 200);
  assert.equal((await request(portalPath + '/workspace?orgId=' + orgId, { headers: headers(editor) })).status, 403);
});

test('production and partially configured Cloudflare setups disable local tokens', async t => {
  for (const options of [{ cloudflare: {} }, { production: false, cloudflare: { audience: 'incomplete' } }]) {
    const request = await start(t, options);
    assert.deepEqual(await (await request('/api/staff-auth')).json(), { mode: 'unavailable' });
    assert.equal((await request('/api/admin/session', { headers: { Authorization: 'Bearer development-token' } })).status, 503);
  }
});
