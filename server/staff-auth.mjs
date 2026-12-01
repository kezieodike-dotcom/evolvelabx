import { createHash, timingSafeEqual } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const compare = (value, secret) => Boolean(secret) && timingSafeEqual(
  createHash('sha256').update(value).digest(),
  createHash('sha256').update(secret).digest(),
);
const emails = value => new Set((value || '').split(',').map(email => email.trim().toLowerCase()).filter(Boolean));

function httpsUrl(value) {
  const url = URL.parse(value || '');
  return url?.protocol === 'https:' && !url.username && !url.password ? url : null;
}

export function createStaffAuth({ adminToken, editorToken, cloudflare, production, publicUrl, roleLimit = () => null, portalAccess = () => false }) {
  const team = httpsUrl(cloudflare.teamDomain);
  const admin = httpsUrl(cloudflare.adminUrl);
  const audience = cloudflare.audience?.trim();
  const administrators = emails(cloudflare.adminEmails);
  const editors = emails(cloudflare.editorEmails);
  const accessConfigured = Object.values(cloudflare).some(Boolean);
  const accessReady = team?.hostname.endsWith('.cloudflareaccess.com') &&
    team.href === team.origin + '/' && team.port === '' &&
    admin?.pathname === '/admin' && !admin.search && !admin.hash && audience &&
    (administrators.size || editors.size);
  const keys = accessReady && (cloudflare.keySet || createRemoteJWKSet(new URL('/cdn-cgi/access/certs', team)));
  const logoutUrl = accessReady && new URL('/cdn-cgi/access/logout', admin);
  const isLocal = req => !accessConfigured && !production && loopback.has(req.socket.remoteAddress) && (adminToken || editorToken);

  return {
    roster: () => [...new Set([...administrators,...editors])].map(email => {
      const assigned = administrators.has(email) ? 'admin' : 'editor';
      return { email, assigned, role: roleLimit(email) || assigned };
    }),
    origin: accessReady ? admin.origin : null,
    config(req, res) {
      if (accessReady) return res.json({
        mode: 'cloudflare', signInUrl: admin.href, signOutUrl: logoutUrl.href, publicUrl: httpsUrl(publicUrl)?.origin || '/',
      });
      return res.json({ mode: isLocal(req) ? 'local' : 'unavailable' });
    },
    async guard(req, res, next) {
      if (accessReady) {
        const assertion = req.get('cf-access-jwt-assertion');
        if (!assertion) return res.status(401).json({ error: 'Sign in through Cloudflare Access to continue.' });
        let identity;
        try {
          const { payload } = await jwtVerify(assertion, keys, {
            issuer: team.origin,
            audience,
            algorithms: ['RS256'],
            requiredClaims: ['exp', 'sub', 'email'],
          });
          identity = payload.type === 'app' && payload.sub && typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
        } catch {
          return res.status(401).json({ error: 'Your Cloudflare Access session could not be verified. Sign in again.' });
        }
        const role = administrators.has(identity) ? 'admin' : editors.has(identity) ? 'editor' : null;
        if (!role) return res.status(403).json({ error: 'This account has no staff workspace access.' });
        if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('origin') !== admin.origin) {
          return res.status(403).json({ error: 'This request origin is not allowed.' });
        }
        const limit = roleLimit(identity);
        if (limit === 'disabled') return res.status(403).json({ error: 'Staff workspace access is disabled.' });
        req.staff = { role: limit === 'editor' ? 'editor' : role, email: identity };
        if (portalAccess(identity)) req.staff.portalAccess = true;
      } else if (isLocal(req)) {
        const token = req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1] || '';
        const role = compare(token, adminToken) ? 'admin' : compare(token, editorToken) ? 'editor' : null;
        if (!role) return res.status(401).json({ error: 'Enter a valid local staff token.' });
        req.staff = { role, email: null };
      } else {
        return res.status(503).json({ error: 'Staff sign-in is unavailable.' });
      }

      req.role = req.staff.role;
      const assignedPortal = req.staff.portalAccess && /^\/portal(?:\/|$)/i.test(req.path);
      if (req.role === 'editor' && !assignedPortal && !/^\/(?:session\/?$|content\/?$|revisions\/|blog-media(?:\/?$|\/)|blog-search\/)/i.test(req.path)) {
        return res.status(403).json({ error: 'Administrator access required.' });
      }
      next();
    },
  };
}
