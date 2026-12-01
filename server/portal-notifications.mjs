import { handOffEmail, httpsUrl } from './email-adapter.mjs';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const messages = {
  ticket_received: ['Evolve received your request', 'Open the client portal to see your request and its reference.'],
  ticket_reply: ['New reply from Evolve', 'Open the client portal to read the reply.'],
  deliverable_review: ['An Evolve deliverable is ready for review', 'Open the client portal to review the deliverable.'],
  feature_decision: ['Evolve updated your feature request', 'Open the client portal to see the decision or next step.'],
  feature_reply: ['New reply about your feature request', 'Open the client portal to read the reply.'],
  deliverable_decision: ['An Evolve project review was recorded', 'Open the client portal to see the review and next steps.'],
  project_update: ['Evolve updated your project', 'Open the client portal to see the update and next steps.'],
  invitation: ['You’re invited to the Evolve client portal', 'Use this private link to accept your invitation and open your workspace.'],
  register: ['Verify your email for Evolve', 'Use this private link to set up your portal account.'],
  recover: ['Reset your Evolve password', 'Use this private link to choose a new password.'],
  software_received: ['Evolve received your software brief', 'Sign in to see your request and its reference.'],
  software_updated: ['Evolve updated your software request', 'Sign in to read the update and see what happens next.'],
};

const challengeKinds = { register: '/portal/start/verify', recover: '/portal/recover/reset' };
const isSoftwareUpdate = kind => ['software_received', 'software_updated'].includes(kind);

const preferenceByKind = new Map([
  ['ticket_reply', 'supportReplies'],
  ['deliverable_review', 'projectUpdates'],
  ['deliverable_decision', 'projectUpdates'],
  ['project_update', 'projectUpdates'],
  ['feature_reply', 'projectUpdates'],
  ['feature_decision', 'projectUpdates'],
]);

function sealInvitation(value, key, id) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(Buffer.from(id));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), encrypted]).toString('base64url');
}

function unsealInvitation(envelope, key, id) {
  const bytes = Buffer.from(envelope, 'base64url');
  const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
  decipher.setAAD(Buffer.from(id));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8'));
}

export function createPortalNotifications(db, {
  destination = process.env.PORTAL_NOTIFICATION_WEBHOOK_URL,
  token = process.env.PORTAL_NOTIFICATION_WEBHOOK_TOKEN,
  publicOrigin = process.env.APP_URL,
  inviteKey = process.env.PORTAL_NOTIFICATION_INVITE_KEY,
  getRecipient,
  isInvitationActive,
  isChallengeActive,
  request = fetch,
  now = Date.now,
} = {}) {
  const endpoint = httpsUrl(destination);
  const site = httpsUrl(publicOrigin);
  const envelopeKey = /^[A-Za-z0-9_-]{43}$/.test(inviteKey || '') ? Buffer.from(inviteKey, 'base64url') : null;
  db.exec(`CREATE TABLE IF NOT EXISTS portal_notification_outbox (
      id TEXT PRIMARY KEY, org_id TEXT NOT NULL, user_id TEXT NOT NULL, kind TEXT NOT NULL, path TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0, next_attempt INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS portal_notification_delivery ON portal_notification_outbox(status,next_attempt);
    CREATE TABLE IF NOT EXISTS portal_notification_preferences (
      user_id TEXT PRIMARY KEY,
      project_updates INTEGER NOT NULL DEFAULT 1 CHECK (project_updates IN (0, 1)),
      support_replies INTEGER NOT NULL DEFAULT 1 CHECK (support_replies IN (0, 1))
    );`);
  if (!db.prepare('PRAGMA table_info(portal_notification_outbox)').all().some(column => column.name === 'invite_envelope')) {
    db.exec("ALTER TABLE portal_notification_outbox ADD COLUMN invite_envelope TEXT NOT NULL DEFAULT ''");
  }
  const put = db.prepare('INSERT OR IGNORE INTO portal_notification_outbox(id,org_id,user_id,kind,path) VALUES(?,?,?,?,?)');
  const putPrivateLink = db.prepare("INSERT OR IGNORE INTO portal_notification_outbox(id,org_id,user_id,kind,path,invite_envelope) VALUES(?,?,'',?,?,?)");
  const ready = db.prepare("SELECT * FROM portal_notification_outbox WHERE status='pending' AND next_attempt<=? ORDER BY rowid LIMIT 25");
  const claim = db.prepare("UPDATE portal_notification_outbox SET next_attempt=? WHERE id=? AND status='pending' AND next_attempt<=?");
  const update = db.prepare("UPDATE portal_notification_outbox SET status=?,attempts=?,next_attempt=?,invite_envelope=CASE WHEN ?='pending' THEN invite_envelope ELSE '' END WHERE id=?");
  const count = db.prepare('SELECT status, count(*) AS total FROM portal_notification_outbox WHERE org_id=? GROUP BY status');
  const readPreferences = db.prepare('SELECT project_updates,support_replies FROM portal_notification_preferences WHERE user_id=?');
  const writePreferences = db.prepare(`
    INSERT INTO portal_notification_preferences(user_id,project_updates,support_replies) VALUES(?,?,?)
    ON CONFLICT(user_id) DO UPDATE SET project_updates=excluded.project_updates,support_replies=excluded.support_replies
  `);

  function getPreferences(userId) {
    const row = readPreferences.get(userId);
    return { projectUpdates: row?.project_updates !== 0, supportReplies: row?.support_replies !== 0 };
  }

  function setPreferences(userId, { projectUpdates, supportReplies }) {
    writePreferences.run(userId, Number(projectUpdates), Number(supportReplies));
  }

  function allowsEmail(userId, kind) {
    const preference = preferenceByKind.get(kind);
    return !preference || getPreferences(userId)[preference];
  }

  function enqueue({ organizationId, userId, kind, key, path }) {
    if (kind === 'invitation' || Object.hasOwn(challengeKinds, kind) || !Object.hasOwn(messages, kind) ||
      !/^\/portal(?:\/[A-Za-z0-9_-]+)*$/.test(path) || (!organizationId && !isSoftwareUpdate(kind)) || !userId || !key) return;
    if (!allowsEmail(userId, kind)) return;
    const id = createHash('sha256').update(JSON.stringify([organizationId, userId, kind, key])).digest('hex');
    put.run(id, organizationId || '', userId, kind, path);
  }

  function counts(organizationId) {
    const total = Object.fromEntries(count.all(organizationId).map(row => [row.status, row.total]));
    return { pending: total.pending || 0, failed: total.failed || 0, handedOff: total.handedOff || 0 };
  }

  function softwareCounts() {
    const rows = db.prepare(`SELECT kind,status,count(*) AS value FROM portal_notification_outbox
      WHERE kind IN ('software_received','software_updated','register','recover') AND status IN ('pending','failed') GROUP BY kind,status`).all();
    const counts = { pending: 0, failed: 0, failedPrivateLinks: 0 };
    for (const row of rows) {
      if (row.status === 'pending') counts.pending += row.value;
      else if (isSoftwareUpdate(row.kind)) counts.failed += row.value;
      else counts.failedPrivateLinks += row.value;
    }
    return counts;
  }

  function retrySoftwareUpdates() {
    return db.prepare(`UPDATE portal_notification_outbox SET status='pending',attempts=0,next_attempt=0
      WHERE kind IN ('software_received','software_updated') AND status='failed'`).run().changes;
  }

  function enqueueInvitation({ organizationId, email, token: invitationToken }) {
    if (!endpoint || !site || !envelopeKey || !isInvitationActive || !organizationId || !email || !invitationToken) return false;
    const id = createHash('sha256').update(JSON.stringify(['invitation', organizationId, invitationToken])).digest('hex');
    putPrivateLink.run(id, organizationId, 'invitation', '/portal/invite', sealInvitation({ email, token: invitationToken }, envelopeKey, id));
    return true;
  }

  const canSendChallenges = Boolean(endpoint && site && envelopeKey && isChallengeActive);
  function enqueueChallenge({ email, token: challengeToken, purpose }) {
    if (!canSendChallenges || !Object.hasOwn(challengeKinds, purpose)) return false;
    const id = createHash('sha256').update(JSON.stringify([purpose, challengeToken])).digest('hex');
    putPrivateLink.run(id, '', purpose, challengeKinds[purpose], sealInvitation({ email, token: challengeToken }, envelopeKey, id));
    return true;
  }

  async function deliver() {
    if (!endpoint || !site) return;
    for (const item of ready.all(now())) {
      if (!claim.run(now() + 60_000, item.id, now()).changes) continue;
      let recipient;
      const url = new URL(item.path, site);
      if (/^\/portal\/projects\/[\w-]+$/.test(item.path) && item.org_id) url.searchParams.set('workspace', item.org_id);
      if (item.kind === 'invitation' || Object.hasOwn(challengeKinds, item.kind)) {
        if (!envelopeKey) continue;
        try {
          const link = unsealInvitation(item.invite_envelope, envelopeKey, item.id);
          const active = item.kind === 'invitation'
            ? isInvitationActive?.(item.org_id, link.token, link.email)
            : isChallengeActive?.(item.kind, link.token, link.email);
          if (active) {
            recipient = link.email;
            url.hash = new URLSearchParams({ token: link.token }).toString();
          }
        } catch {
          update.run('failed', item.attempts, 0, 'failed', item.id);
          continue;
        }
      } else {
        if (typeof getRecipient !== 'function') continue;
        if (allowsEmail(item.user_id, item.kind)) recipient = getRecipient(item.org_id, item.user_id, item.path, item.kind);
      }
      if (!recipient || recipient.toLowerCase().endsWith('@evolvelabx.test')) {
        update.run('suppressed', item.attempts, 0, 'suppressed', item.id);
        continue;
      }
      const attempts = item.attempts + 1;
      const [subject, copy] = messages[item.kind];
      const text = `${copy}\n\n${url.href}`;
      const result = await handOffEmail({ endpoint, token, request, id: item.id, attempts, now, message: { to: recipient, subject, text } });
      update.run(result.status, attempts, result.next, result.status, item.id);
    }
  }
  return { enqueue, enqueueInvitation, enqueueChallenge, canSendChallenges, counts, softwareCounts, retrySoftwareUpdates, deliver, getPreferences, setPreferences };
}
