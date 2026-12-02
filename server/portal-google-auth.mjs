import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const callbackPath = '/api/portal/auth/google/callback';
const cookieName = 'evx_google_flow';
const lifetime = 10 * 60_000;
const secret = () => randomBytes(32).toString('base64url');
const returnPaths = { signIn: '/portal', project: '/portal/start', link: '/portal/account' };

export function registerPortalGoogleAuth(router, {
  db, production, authenticate, activeSession, cookieValue, hash, createSession, withTransaction, audit,
  softwareRequestsEnabled,
}, {
  clientId = process.env.PORTAL_GOOGLE_CLIENT_ID,
  clientSecret = process.env.PORTAL_GOOGLE_CLIENT_SECRET,
  appUrl = process.env.APP_URL,
  request = fetch,
  verificationKey = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs')),
} = {}) {
  let origin;
  try {
    const url = new URL(appUrl);
    if (url.protocol === 'https:' || (!production && url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) origin = url.origin;
  } catch {}
  if (!clientId || !clientSecret || !origin) return { enabled: false, isLinked: () => false };

  db.exec(`
    CREATE TABLE IF NOT EXISTS portal_google_accounts (
      subject TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES portal_users(id), created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_google_flows (
      state_hash TEXT PRIMARY KEY, verifier TEXT NOT NULL, nonce TEXT NOT NULL, purpose TEXT NOT NULL,
      session_hash TEXT, expires_at INTEGER NOT NULL
    );
  `);
  const accountBySubject = db.prepare('SELECT u.id,u.disabled FROM portal_google_accounts g JOIN portal_users u ON u.id=g.user_id WHERE g.subject=?');
  const identityByUser = db.prepare('SELECT subject FROM portal_google_accounts WHERE user_id=?');
  const accountByEmail = db.prepare('SELECT id FROM portal_users WHERE email=?');
  const cookieOptions = { httpOnly: true, sameSite: 'lax', path: callbackPath, secure: origin.startsWith('https:') };
  const callback = new URL(callbackPath, origin).href;
  const finish = (res, purpose, status) => res.redirect(303, `${returnPaths[purpose]}${status ? `?google=${status}` : ''}`);

  function begin(res, purpose, sessionHash = null) {
    const state = secret();
    const verifier = secret();
    const nonce = secret();
    const time = Date.now();
    withTransaction(() => {
      db.prepare('DELETE FROM portal_google_flows WHERE expires_at<=?').run(time);
      db.prepare('INSERT INTO portal_google_flows(state_hash,verifier,nonce,purpose,session_hash,expires_at) VALUES(?,?,?,?,?,?)')
        .run(hash(state), verifier, nonce, purpose, sessionHash, time + lifetime);
    });
    const authorize = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authorize.search = new URLSearchParams({
      client_id: clientId, redirect_uri: callback, response_type: 'code', scope: 'openid email profile',
      state, nonce, code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256', prompt: 'select_account',
    }).toString();
    res.cookie(cookieName, state, { ...cookieOptions, maxAge: lifetime });
    return purpose === 'link' ? res.json({ url: authorize.href }) : res.redirect(303, authorize.href);
  }

  router.get('/auth/google', (req, res) => begin(res, req.query.return === 'start' && softwareRequestsEnabled ? 'project' : 'signIn'));
  router.post('/auth/google/link', authenticate, (req, res) => {
    if (req.get('origin') !== origin) return res.status(403).json({ error: 'Start from your Evolve account settings.' });
    return begin(res, 'link', req.portalSessionHash);
  });

  router.get('/auth/google/callback', async (req, res) => {
    res.set('Referrer-Policy', 'no-referrer');
    const { state, code, error } = req.query;
    const flow = typeof state === 'string' && /^[\w-]{43}$/.test(state) && cookieValue(req, cookieName) === state
      ? db.prepare('DELETE FROM portal_google_flows WHERE state_hash=? AND expires_at>? RETURNING *').get(hash(state), Date.now()) : undefined;
    if (!flow) return finish(res, 'signIn', 'expired');
    res.clearCookie(cookieName, cookieOptions);
    if (error || typeof code !== 'string' || !code || code.length > 4096) return finish(res, flow.purpose, 'cancelled');

    try {
      const exchange = await request('https://oauth2.googleapis.com/token', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
        body: new URLSearchParams({
          code, client_id: clientId, client_secret: clientSecret, redirect_uri: callback,
          grant_type: 'authorization_code', code_verifier: flow.verifier,
        }),
      });
      if (!exchange.ok) return finish(res, flow.purpose, 'unavailable');
      const { id_token: idToken } = await exchange.json();
      if (typeof idToken !== 'string') return finish(res, flow.purpose, 'unavailable');
      const { payload } = await jwtVerify(idToken, verificationKey, {
        issuer: ['https://accounts.google.com', 'accounts.google.com'], audience: clientId,
        algorithms: ['RS256'], requiredClaims: ['exp', 'iat', 'sub'], maxTokenAge: '10m',
      });
      const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
      const { sub: subject } = payload;
      if (typeof subject !== 'string' || !subject || subject.length > 255 || payload.nonce !== flow.nonce || (payload.azp && payload.azp !== clientId)
        || (payload.email_verified !== true && payload.email_verified !== 'true')
        || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        || (production && email.endsWith('@evolvelabx.test'))) return finish(res, flow.purpose, 'unavailable');

      const result = withTransaction(() => {
        const linked = accountBySubject.get(subject);
        if (flow.purpose === 'link') {
          const session = activeSession(req);
          if (!session || session.token_hash !== flow.session_hash) return { status: 'expired' };
          const current = identityByUser.get(session.user_id);
          if (email !== session.email || (linked && linked.id !== session.user_id) || (current && current.subject !== subject)) return { status: 'mismatch' };
          if (!current) {
            db.prepare('INSERT INTO portal_google_accounts(subject,user_id,created_at) VALUES(?,?,?)').run(subject, session.user_id, new Date().toISOString());
            audit(session.user_id, null, 'account.google_linked', 'user', session.user_id);
          }
          return { status: 'linked' };
        }
        if (linked) return linked.disabled ? { status: 'unavailable' } : { userId: linked.id };
        if (accountByEmail.get(email)) return { status: 'existing' };
        if (flow.purpose !== 'project' || !softwareRequestsEnabled) return { status: 'register' };
        if (!email.endsWith('@gmail.com') && !(typeof payload.hd === 'string' && payload.hd)) return { status: 'verifyEmail' };

        const userId = randomUUID();
        const name = typeof payload.name === 'string' ? payload.name.trim().replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 120) : '';
        const created = new Date().toISOString();
        db.prepare('INSERT INTO portal_users(id,email,name,password_hash,created_at) VALUES(?,?,?,?,?)')
          .run(userId, email, name || email.split('@')[0], '', created);
        db.prepare('INSERT INTO portal_google_accounts(subject,user_id,created_at) VALUES(?,?,?)').run(subject, userId, created);
        audit(userId, null, 'account.google_created', 'user', userId);
        return { userId };
      });
      if (result.userId) createSession(result.userId, res);
      return finish(res, flow.purpose, result.status);
    } catch (cause) {
      console.error('Portal Google sign-in failed:', cause?.code || cause?.name || 'unknown');
      return finish(res, flow.purpose, 'unavailable');
    }
  });

  return { enabled: true, isLinked: userId => Boolean(identityByUser.get(userId)) };
}
