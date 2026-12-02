import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { generateKeyPair, SignJWT } from 'jose';
import { createApp } from '../server/app.mjs';

const authPath = '/api/portal/auth/google';
const origin = 'http://127.0.0.1:3002';
const clientId = 'evolve-test.apps.googleusercontent.com';

test('Google sign-in preserves account ownership and returns new clients to their project', async t => {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const tokens = new Map();
  const { app, db } = createApp({
    database: ':memory:', production: false, adminToken: 'google-test-staff',
    softwareRequests: true, cloudflare: {},
    portalGoogle: {
      appUrl: origin, clientId, clientSecret: 'test-secret', verificationKey: publicKey,
      request: async (url, { body }) => {
        assert.equal(url, 'https://oauth2.googleapis.com/token');
        assert.equal(body.get('redirect_uri'), origin + authPath + '/callback');
        const entry = tokens.get(body.get('code'));
        assert.equal(createHash('sha256').update(body.get('code_verifier')).digest('base64url'), entry.challenge);
        return Response.json({ id_token: entry.token });
      },
    },
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); db.close(); });
  const root = 'http://127.0.0.1:' + server.address().port;

  function get(path, headers) {
    return fetch(root + path, { redirect: 'manual', headers });
  }

  function post(path, body, headers) {
    return fetch(root + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
      redirect: 'manual', body: JSON.stringify(body),
    });
  }

  const cookie = (response, name) => response.headers.getSetCookie().find(value => value.startsWith(name + '='))?.split(';')[0];
  const sessionCookie = response => cookie(response, 'evx_portal_session');
  const location = response => response.headers.get('location');

  async function begin({ start = false, session } = {}) {
    const response = session
      ? await post(authPath + '/link', {}, { Origin: origin, Cookie: session })
      : await get(authPath + (start ? '?return=start' : ''));
    const authorize = new URL(session ? (await response.json()).url : location(response));
    assert.equal(authorize.origin, 'https://accounts.google.com');
    assert.equal(authorize.searchParams.get('code_challenge_method'), 'S256');
    assert.equal(authorize.searchParams.get('redirect_uri'), origin + authPath + '/callback');
    return { params: authorize.searchParams, cookie: cookie(response, 'evx_google_flow') };
  }

  async function complete(flow, { email, subject, session, nonce, audience = clientId, workspace } = {}) {
    const code = 'code-' + tokens.size;
    const token = await new SignJWT({
      email: email || 'founder@gmail.com', email_verified: true, name: 'Evolve Founder',
      nonce: nonce ?? flow.params.get('nonce'), hd: workspace,
    }).setProtectedHeader({ alg: 'RS256' }).setIssuer('https://accounts.google.com')
      .setSubject(subject || 'founder-id').setAudience(audience).setIssuedAt().setExpirationTime('5m').sign(privateKey);
    tokens.set(code, { token, challenge: flow.params.get('code_challenge') });
    const path = authPath + '/callback?' + new URLSearchParams({ state: flow.params.get('state'), code });
    const headers = { Cookie: [flow.cookie, session].filter(Boolean).join('; ') };
    return { response: await get(path, headers), replay: () => get(path, headers) };
  }

  const config = await (await get('/api/portal/config')).json();
  assert.equal(config.googleSignIn, true);
  const unlinked = await complete(await begin());
  assert.equal(location(unlinked.response), '/portal?google=register');
  assert.equal(sessionCookie(unlinked.response), undefined);

  const signup = await complete(await begin({ start: true }));
  assert.equal(location(signup.response), '/portal/start');
  const newSession = sessionCookie(signup.response);
  assert.ok(newSession);
  assert.equal(location(await signup.replay()), '/portal?google=expired');
  const first = await (await get('/api/portal/account', { Cookie: newSession })).json();
  assert.equal(first.user.email, 'founder@gmail.com');
  assert.equal(first.googleConnected, true);
  assert.equal(first.hasPassword, false);
  const returning = await complete(await begin());
  const active = await (await get('/api/portal/session', { Cookie: sessionCookie(returning.response) })).json();
  assert.equal(active.user.id, first.user.id);
  assert.deepEqual(active.organizations, []);

  const invalid = await complete(await begin({ start: true }), { nonce: 'wrong' });
  assert.equal(location(invalid.response), '/portal/start?google=unavailable');
  assert.equal(sessionCookie(invalid.response), undefined);
  const outside = await complete(await begin({ start: true }), { email: 'founder@example.org', subject: 'outside' });
  assert.equal(location(outside.response), '/portal/start?google=verifyEmail');

  const staff = async body => (await post('/api/admin/portal/actions', body, {
    Authorization: 'Bearer google-test-staff',
  })).json();
  const { organization } = await staff({ action: 'create_organization', name: 'Existing workspace' });
  const email = 'existing@example.org';
  const { token } = await staff({ action: 'invite_user', orgId: organization.id, name: 'Client', email, role: 'admin' });
  const accepted = await post('/api/portal/invite/accept', { token, password: 'Original client password' });
  const existingSession = sessionCookie(accepted);
  const { user } = await accepted.json();
  const collision = await complete(await begin({ start: true }), { email, subject: 'existing-id', workspace: 'example.org' });
  assert.equal(location(collision.response), '/portal/start?google=existing');
  assert.equal(sessionCookie(collision.response), undefined);
  assert.equal((await post(authPath + '/link', {}, { Cookie: existingSession })).status, 403);

  const wrongAccount = await complete(await begin({ session: existingSession }), {
    email: 'different@gmail.com', subject: 'different-id', session: existingSession,
  });
  assert.equal(location(wrongAccount.response), '/portal/account?google=mismatch');
  const linked = await complete(await begin({ session: existingSession }), {
    email, subject: 'existing-id', workspace: 'example.org', session: existingSession,
  });
  assert.equal(location(linked.response), '/portal/account?google=linked');
  const linkedLogin = await complete(await begin(), { email, subject: 'existing-id', workspace: 'example.org' });
  const workspaceSession = await (await get('/api/portal/session', { Cookie: sessionCookie(linkedLogin.response) })).json();
  assert.equal(workspaceSession.user.id, user.id);
  assert.equal(workspaceSession.organizations[0].id, organization.id);
});
