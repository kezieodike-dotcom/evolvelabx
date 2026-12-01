import express from 'express';
import { randomBytes, randomUUID } from 'node:crypto';

const statuses = {
  draft: 'Draft', submitted: 'Submitted', reviewing: 'Under review', needs_input: 'Needs your input',
  proposal: 'Proposal ready', kickoff: 'Preparing kickoff', started: 'Project started', closed: 'Closed', withdrawn: 'Withdrawn',
};
const inReview = ['submitted', 'reviewing', 'needs_input', 'proposal', 'kickoff'];
const fields = {
  organizationName: 160, title: 160, problem: 3500, users: 600, priority: 1500, contactRole: 160,
  contactMethod: 160, buildType: 160, tools: 1000, exampleUrl: 2000, targetDate: 10, budget: 160, dependencies: 1200,
};
const readText = (value, max = 4000) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };

function chosenOrg(value) {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || !/^[\w-]{1,120}$/.test(value)) fail(400, 'Choose a valid workspace.');
  return value;
}

function required(value, label, max) {
  const normalized = readText(value, max);
  if (!normalized) fail(400, 'Complete ' + label + '.');
  return normalized;
}

function calendarDate(value) {
  const result = readText(value);
  if (!result) return '';
  const date = new Date(result);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result) || !Number.isFinite(date.valueOf()) || !date.toISOString().startsWith(result)) {
    fail(400, 'Enter a valid calendar date.');
  }
  return result;
}

function readBrief(value) {
  const brief = Object.fromEntries(Object.entries(fields).map(([field, max]) => [field, readText(value?.[field], max)]));
  brief.targetDate = calendarDate(brief.targetDate);
  if (brief.exampleUrl) {
    let url;
    try { url = new URL(brief.exampleUrl); } catch { fail(400, 'Use a valid reference link.'); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) fail(400, 'Use a public web address for your reference link.');
  }
  return brief;
}

function validateBrief(brief) {
  for (const [field, label] of Object.entries({
    organizationName: 'the organisation name', title: 'the working title', problem: 'what the software should solve',
    users: 'who will use it', priority: 'what you want to improve first',
  })) required(brief[field], label);
}

export function createSoftwareRequests({
  db, enabled, production, notifications, authenticate, membership, organizationSummary, hash, passwordHash,
  storeSession, setSessionCookie, withTransaction, audit, insertProject, getOrg, staffActor,
}) {
  const client = express.Router();
  const staff = express.Router();
  db.exec(`
    CREATE TABLE IF NOT EXISTS portal_onboarding_challenges (
      token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, purpose TEXT NOT NULL,
      created_at TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT
    );
    CREATE INDEX IF NOT EXISTS portal_onboarding_challenges_email ON portal_onboarding_challenges(email,purpose,created_at);
    CREATE TABLE IF NOT EXISTS portal_software_requests (
      id TEXT PRIMARY KEY, reference TEXT NOT NULL UNIQUE, draft_key TEXT NOT NULL, requester_id TEXT NOT NULL REFERENCES portal_users(id),
      org_id TEXT REFERENCES portal_organizations(id), brief TEXT NOT NULL, step INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'draft',
      version INTEGER NOT NULL DEFAULT 1, owner TEXT NOT NULL DEFAULT '', follow_up TEXT NOT NULL DEFAULT '',
      proposal_revision INTEGER NOT NULL DEFAULT 0, agreement TEXT NOT NULL DEFAULT '',
      project_id TEXT UNIQUE REFERENCES portal_projects(id), privacy_accepted_at TEXT,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL, submitted_at TEXT, UNIQUE(requester_id,draft_key)
    );
    CREATE INDEX IF NOT EXISTS portal_software_requests_org ON portal_software_requests(org_id,updated_at);
    CREATE INDEX IF NOT EXISTS portal_software_requests_status ON portal_software_requests(status,submitted_at);
    CREATE TABLE IF NOT EXISTS portal_software_activity (
      id INTEGER PRIMARY KEY, request_id TEXT NOT NULL REFERENCES portal_software_requests(id) ON DELETE CASCADE,
      kind TEXT NOT NULL, visibility TEXT NOT NULL, actor TEXT NOT NULL, message TEXT NOT NULL,
      proposal_revision INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS portal_software_activity_request ON portal_software_activity(request_id,id);
    CREATE TABLE IF NOT EXISTS portal_software_proposals (
      request_id TEXT NOT NULL REFERENCES portal_software_requests(id), revision INTEGER NOT NULL,
      kind TEXT NOT NULL, scope TEXT NOT NULL, assumptions TEXT NOT NULL, timing TEXT NOT NULL, terms TEXT NOT NULL, created_at TEXT NOT NULL,
      PRIMARY KEY(request_id,revision)
    );
  `);
  const now = () => new Date().toISOString();
  const get = db.prepare('SELECT * FROM portal_software_requests WHERE id=?');
  const getAccount = db.prepare('SELECT id,name,email,disabled FROM portal_users WHERE email=?');
  const getUser = db.prepare('SELECT id,name,email FROM portal_users WHERE id=? AND disabled=0');
  const getOrgAdmin = (orgId, userId) => membership(userId, orgId)?.role === 'admin';
  const activeChallenge = db.prepare(`SELECT * FROM portal_onboarding_challenges
    WHERE token_hash=? AND purpose=? AND used_at IS NULL AND expires_at>?`);
  const lookupChallenge = (purpose, token) => typeof token === 'string' && /^[a-zA-Z0-9_-]{43}$/.test(token)
    ? activeChallenge.get(hash(token), purpose, now()) : undefined;

  function route(handler) {
    return (req, res, next) => {
      try { return handler(req, res); }
      catch (error) {
        if (error?.status) return res.status(error.status).json({ error: error.message });
        return next(error);
      }
    };
  }

  function canView(row, userId) {
    if (!row) return false;
    if (!row.org_id) return row.requester_id === userId;
    const role = membership(userId, row.org_id)?.role;
    if (row.status === 'draft') return row.requester_id === userId && role === 'admin';
    return Boolean(role && (row.requester_id === userId || role === 'admin'));
  }

  function requesterEmail(userId, path) {
    const requestId = /^\/portal\/requests\/([a-z0-9-]+)$/.exec(path)?.[1];
    const row = requestId && get.get(requestId);
    return row && row.status !== 'draft' && row.requester_id === userId && canView(row, userId)
      ? getUser.get(userId)?.email : undefined;
  }

  function response(row, { full = false, staffView = false, userId } = {}) {
    const brief = JSON.parse(row.brief);
    const result = {
      id: row.id, reference: row.reference, status: row.status, statusLabel: statuses[row.status], orgId: row.org_id,
      title: brief.title, organizationName: brief.organizationName, updatedAt: row.updated_at,
      submittedAt: row.submitted_at, projectId: row.project_id, owner: row.owner, version: row.version,
    };
    if (staffView) {
      result.contact = getUser.get(row.requester_id) ?? null;
      result.followUp = row.follow_up;
      result.agreement = row.agreement;
    }
    if (!full) return result;
    result.brief = brief;
    result.step = row.step;
    result.canRespond = row.requester_id === userId && (!row.org_id || getOrgAdmin(row.org_id, userId));
    result.activity = db.prepare(`SELECT id,kind,actor,message,visibility,proposal_revision AS proposalRevision,created_at AS createdAt
      FROM portal_software_activity WHERE request_id=? AND (visibility='client' OR ?=1) ORDER BY id`).all(row.id, Number(staffView));
    result.proposals = db.prepare(`SELECT revision,kind,scope,assumptions,timing,terms,created_at AS createdAt
      FROM portal_software_proposals WHERE request_id=? ORDER BY revision DESC`).all(row.id);
    return result;
  }

  function log(row, kind, actor, message, visibility = 'client', proposalRevision = 0) {
    const changed = db.prepare('INSERT INTO portal_software_activity(request_id,kind,actor,message,visibility,proposal_revision,created_at) VALUES(?,?,?,?,?,?,?)')
      .run(row.id, kind, actor, message, visibility, proposalRevision, now());
    return String(changed.lastInsertRowid);
  }

  function updateState(row, status, patch = {}) {
    const next = {
      owner: row.owner, followUp: row.follow_up, proposalRevision: row.proposal_revision, agreement: row.agreement,
      projectId: row.project_id, orgId: row.org_id, ...patch,
    };
    db.prepare(`UPDATE portal_software_requests SET status=?,owner=?,follow_up=?,proposal_revision=?,agreement=?,project_id=?,org_id=?,
      version=version+1,updated_at=? WHERE id=?`).run(status, next.owner, next.followUp, next.proposalRevision, next.agreement,
      next.projectId, next.orgId, now(), row.id);
  }

  function notify(row, kind, key) {
    notifications.enqueue({
      organizationId: row.org_id, userId: row.requester_id, kind, key: row.id + ':' + key, path: '/portal/requests/' + row.id,
    });
  }

  function requireVersion(row, version) {
    if (row.version !== version) fail(409, 'This request changed since you opened it. Reload and review the latest version.');
  }

  client.use(['/onboarding', '/software-requests'], (_req, res, next) =>
    enabled ? next() : res.status(404).json({ error: 'Software project onboarding is unavailable.' }));
  staff.use((req, res, next) => {
    if (req.staff?.role !== 'admin') return res.status(403).json({ error: 'Software requests are limited to authorised staff.' });
    return enabled ? next() : res.status(404).json({ error: 'Software project onboarding is unavailable.' });
  });

  client.post('/onboarding/email', route((req, res) => {
    const email = required(req.body?.email, 'your work email', 200).toLowerCase();
    const purpose = req.body?.purpose;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['register', 'recover'].includes(purpose)) fail(400, 'Enter a valid work email.');
    const localPreview = !production && email.endsWith('.test') && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
      && ['127.0.0.1', 'localhost', '::1', '[::1]'].includes(req.hostname);
    if (!localPreview && !notifications.canSendChallenges) fail(503, 'Onboarding email is currently unavailable. Contact Evolve or try again later.');
    const result = withTransaction(() => {
      const account = getAccount.get(email);
      if (account?.disabled || (purpose === 'register' ? account : !account)) return {};
      if (production && email.endsWith('@evolvelabx.test')) return {};
      const latest = db.prepare('SELECT created_at FROM portal_onboarding_challenges WHERE email=? AND purpose=? ORDER BY created_at DESC LIMIT 1').get(email, purpose);
      if (latest && Date.now() - Date.parse(latest.created_at) < 60_000) return {};
      db.prepare('DELETE FROM portal_onboarding_challenges WHERE expires_at<?').run(now());
      db.prepare('UPDATE portal_onboarding_challenges SET used_at=? WHERE email=? AND purpose=? AND used_at IS NULL')
        .run(now(), email, purpose);
      const token = randomBytes(32).toString('base64url');
      db.prepare('INSERT INTO portal_onboarding_challenges(token_hash,email,purpose,created_at,expires_at) VALUES(?,?,?,?,?)')
        .run(hash(token), email, purpose, now(), new Date(Date.now() + 30 * 60_000).toISOString());
      if (!localPreview && !notifications.enqueueChallenge({ email, token, purpose })) fail(503, 'Verification email could not be queued.');
      const path = purpose === 'register' ? '/portal/start/verify' : '/portal/recover/reset';
      return localPreview ? { previewPath: path + '#token=' + token } : {};
    });
    return res.status(202).json({ ok: true, ...result });
  }));

  client.post('/onboarding/complete', route((req, res) => {
    const { token, purpose, password } = req.body || {};
    if (!['register', 'recover'].includes(purpose) || typeof password !== 'string' || password.trim().length < 10 || password.length > 128) {
      fail(400, 'Choose a password of 10 to 128 characters.');
    }
    const name = purpose === 'register' ? required(req.body.name, 'your name', 120) : '';
    const result = withTransaction(() => {
      const challenge = lookupChallenge(purpose, token);
      if (!challenge) fail(400, 'This link expired or was already used. Request a new email.');
      const account = getAccount.get(challenge.email);
      if (account?.disabled || (purpose === 'register' ? account : !account)) fail(400, 'This link is unavailable. Start again or sign in.');
      const userId = account?.id || randomUUID();
      if (purpose === 'register') {
        db.prepare('INSERT INTO portal_users(id,email,name,password_hash,created_at) VALUES(?,?,?,?,?)')
          .run(userId, challenge.email, name, passwordHash(password), now());
      } else {
        db.prepare('UPDATE portal_users SET password_hash=? WHERE id=?').run(passwordHash(password), userId);
        db.prepare('UPDATE portal_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL').run(now(), userId);
      }
      db.prepare('UPDATE portal_onboarding_challenges SET used_at=? WHERE token_hash=?').run(now(), challenge.token_hash);
      audit(userId, null, 'account.' + (purpose === 'register' ? 'verified' : 'password_recovered'), 'user', userId);
      return { user: getUser.get(userId), session: storeSession(userId), organizations: organizationSummary(userId) };
    });
    setSessionCookie(res, result.session);
    return res.status(201).json({ user: result.user, organizations: result.organizations });
  }));

  client.use('/software-requests', authenticate);
  client.get('/software-requests', route((req, res) => {
    const userId = req.portalUser.id;
    const rows = db.prepare(`SELECT r.* FROM portal_software_requests r LEFT JOIN portal_memberships m
      ON m.org_id=r.org_id AND m.user_id=? AND m.active=1 WHERE r.requester_id=? OR m.role='admin' ORDER BY r.updated_at DESC`).all(userId, userId);
    return res.json({ requests: rows.filter(row => canView(row, userId)).map(row => response(row)) });
  }));
  client.post('/software-requests', route((req, res) => {
    const userId = req.portalUser.id;
    const { draftKey, step } = req.body || {};
    const orgId = chosenOrg(req.body?.orgId);
    if (typeof draftKey !== 'string' || !/^[\w-]{8,100}$/.test(draftKey)) fail(400, 'Restart this draft and try again.');
    if (orgId && !getOrgAdmin(orgId, userId)) fail(403, 'Choose a workspace you administer.');
    const brief = readBrief(req.body.brief);
    if (orgId) brief.organizationName = getOrg(orgId).name;
    const requestRow = withTransaction(() => {
      const existing = db.prepare('SELECT * FROM portal_software_requests WHERE requester_id=? AND draft_key=?').get(userId, draftKey);
      if (existing) {
        if (!canView(existing, userId) || (existing.org_id || null) !== (orgId || null)) fail(409, 'This draft belongs to a different workspace.');
        return existing;
      }
      const id = randomUUID();
      db.prepare(`INSERT INTO portal_software_requests(id,reference,draft_key,requester_id,org_id,brief,step,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?)`).run(id, 'EVX-B-' + randomBytes(6).toString('hex').toUpperCase(),
        draftKey, userId, orgId || null, JSON.stringify(brief), [1, 2].includes(step) ? step : 1, now(), now());
      return get.get(id);
    });
    return res.status(201).json({ request: response(requestRow, { full: true, userId }) });
  }));
  client.get('/software-requests/:id', route((req, res) => {
    const row = get.get(req.params.id);
    if (!canView(row, req.portalUser.id)) fail(404, 'Software request not found.');
    return res.json({ request: response(row, { full: true, userId: req.portalUser.id }) });
  }));

  client.post('/software-requests/:id', route((req, res) => {
    const userId = req.portalUser.id;
    const { action, version, step, privacyAccepted, proposalRevision } = req.body || {};
    const row = withTransaction(() => {
      const current = get.get(req.params.id);
      if (!canView(current, userId)) fail(404, 'Software request not found.');
      if (current.requester_id !== userId || (current.org_id && !getOrgAdmin(current.org_id, userId))) fail(403, 'Only the authorised requester can make this change.');
      if (action === 'submit' && current.submitted_at) return current;
      requireVersion(current, version);
      if (current.status === 'draft') {
        if (action === 'delete') {
          db.prepare('DELETE FROM portal_software_requests WHERE id=?').run(current.id);
          return null;
        }
        if (action === 'save') {
          const brief = readBrief(req.body.brief);
          if (current.org_id) brief.organizationName = getOrg(current.org_id).name;
          if (![1, 2, 3, 4].includes(step)) fail(400, 'Choose a valid brief step.');
          db.prepare('UPDATE portal_software_requests SET brief=?,step=?,version=version+1,updated_at=? WHERE id=?')
            .run(JSON.stringify(brief), step, now(), current.id);
          return get.get(current.id);
        }
        if (action !== 'submit') fail(409, 'Submit your draft before adding an update.');
        validateBrief(JSON.parse(current.brief));
        if (privacyAccepted !== true) fail(400, 'Acknowledge the privacy notice before submitting.');
        const at = now();
        db.prepare('UPDATE portal_software_requests SET submitted_at=?,privacy_accepted_at=? WHERE id=?').run(at, at, current.id);
        updateState(current, 'submitted');
        const key = log(current, 'submitted', req.portalUser.name, 'Brief submitted');
        audit(userId, current.org_id, 'software_request.submitted', 'software_request', current.id);
        notify(current, 'software_received', key);
      } else if (action === 'withdraw' && inReview.includes(current.status)) {
        updateState(current, 'withdrawn');
        log(current, 'withdrawn', req.portalUser.name, 'Request withdrawn');
        audit(userId, current.org_id, 'software_request.withdrawn', 'software_request', current.id);
      } else if (action === 'reply' && inReview.includes(current.status)) {
        updateState(current, current.status === 'needs_input' ? 'reviewing' : current.status);
        log(current, 'reply', req.portalUser.name, required(req.body.message, 'your reply'));
        audit(userId, current.org_id, 'software_request.replied', 'software_request', current.id);
      } else if (['proceed', 'revise'].includes(action) && current.status === 'proposal') {
        if (proposalRevision !== current.proposal_revision) fail(409, 'Review the current proposal before responding.');
        const message = action === 'proceed' ? 'Client wants to proceed' : required(req.body.message, 'the requested changes');
        updateState(current, action === 'proceed' ? 'kickoff' : 'reviewing');
        log(current, action, req.portalUser.name, message, 'client', proposalRevision);
        audit(userId, current.org_id, 'software_request.' + action, 'software_request', current.id, { proposalRevision });
      } else fail(409, 'That action is unavailable at this stage.');
      return get.get(current.id);
    });
    return res.json({ request: row && response(row, { full: true, userId }) });
  }));

  staff.get('/', route((_req, res) => {
    const rows = db.prepare("SELECT * FROM portal_software_requests WHERE status!='draft' ORDER BY updated_at DESC").all();
    return res.json({ requests: rows.map(row => response(row, { staffView: true })), email: notifications.softwareCounts() });
  }));
  staff.post('/email/retry', route((_req, res) => res.json({ queued: notifications.retrySoftwareUpdates(), email: notifications.softwareCounts() })));
  staff.get('/:id', route((req, res) => {
    const row = get.get(req.params.id);
    if (!row || row.status === 'draft') fail(404, 'Software request not found.');
    return res.json({ request: response(row, { full: true, staffView: true }) });
  }));
  staff.post('/:id', route((req, res) => {
    const actor = staffActor(req);
    const body = req.body || {};
    const { action, version } = body;
    const row = withTransaction(() => {
      const current = get.get(req.params.id);
      if (!current || current.status === 'draft') fail(404, 'Software request not found.');
      if (action === 'kickoff' && current.project_id) return current;
      requireVersion(current, version);
      const staffName = current.owner || 'Evolve';
      let key;
      if (action === 'note') {
        log(current, 'note', actor, required(body.message, 'the note'), 'staff');
        audit(actor, current.org_id, 'software_request.note_added', 'software_request', current.id);
        return current;
      }
      if (!inReview.includes(current.status)) fail(409, 'This request is closed for updates.');
      switch (action) {
        case 'assign': {
          const owner = required(body.owner, 'the request owner', 160);
          updateState(current, current.status === 'submitted' ? 'reviewing' : current.status, { owner, followUp: calendarDate(body.followUp) });
          if (current.owner !== owner) key = log(current, 'assigned', 'Evolve', 'Your request is with ' + owner + '.');
          break;
        }
        case 'ask':
        case 'update': {
          if (action === 'ask' && !['submitted', 'reviewing', 'needs_input'].includes(current.status)) fail(409, 'Record an update or publish a revised proposal at this stage.');
          updateState(current, action === 'ask' ? 'needs_input' : current.status);
          key = log(current, action, staffName, required(body.message, 'the client message'));
          break;
        }
        case 'proposal': {
          const next = body.proposal || {};
          if (!['Build', 'Discovery'].includes(next.kind)) fail(400, 'Choose the proposal type.');
          const proposalRevision = current.proposal_revision + 1;
          db.prepare('INSERT INTO portal_software_proposals(request_id,revision,kind,scope,assumptions,timing,terms,created_at) VALUES(?,?,?,?,?,?,?,?)')
            .run(current.id, proposalRevision, next.kind, required(next.scope, 'the scope'), readText(next.assumptions),
              required(next.timing, 'the estimated timing', 600), required(next.terms, 'the terms or authorised proposal reference'), now());
          updateState(current, 'proposal', { proposalRevision });
          key = log(current, 'proposal', staffName, next.kind + ' proposal ready to review', 'client', proposalRevision);
          break;
        }
        case 'close':
          updateState(current, 'closed');
          key = log(current, 'closed', staffName, required(body.message, 'the reason for closing'));
          break;
        case 'kickoff': {
          if (current.status !== 'kickoff' || body.proposalRevision !== current.proposal_revision) fail(409, 'Wait for the requester to respond to the current proposal.');
          if (body.confirmAuthority !== true) fail(400, 'Confirm the agreement, required clearance and client authority.');
          const agreement = required(body.agreement, 'the signed agreement reference', 200);
          const deliveryLead = required(body.deliveryLead, 'the delivery lead', 160);
          const milestone = required(body.milestone, 'the first milestone', 200);
          const brief = JSON.parse(current.brief);
          const proposal = db.prepare('SELECT scope FROM portal_software_proposals WHERE request_id=? AND revision=?').get(current.id, current.proposal_revision);
          if (!getUser.get(current.requester_id)) fail(409, 'The requesting account is unavailable.');
          const selectedOrg = chosenOrg(body.orgId);
          if (current.org_id && selectedOrg && current.org_id !== selectedOrg) fail(409, 'This request belongs to a different organisation.');
          let orgId = current.org_id || selectedOrg;
          if (orgId) {
            if (!getOrg(orgId) || !getOrgAdmin(orgId, current.requester_id)) fail(409, 'Confirm the requester’s administrator access in this organisation before kickoff.');
          } else {
            const orgName = required(body.organizationName || brief.organizationName, 'the confirmed organisation name', 160);
            if (db.prepare('SELECT 1 FROM portal_organizations WHERE name=? COLLATE NOCASE').get(orgName)) fail(409, 'An organisation already uses this name. Verify it and select the existing workspace.');
            orgId = randomUUID();
            db.prepare('INSERT INTO portal_organizations(id,name,referral_code,created_at) VALUES(?,?,?,?)')
              .run(orgId, orgName, 'EVX-' + randomBytes(5).toString('hex').toUpperCase(), now());
            audit(actor, orgId, 'organization.created', 'organization', orgId);
            db.prepare("INSERT INTO portal_memberships(user_id,org_id,role) VALUES(?,?,'admin')").run(current.requester_id, orgId);
            audit(actor, orgId, 'membership.confirmed', 'membership', current.requester_id);
          }
          const projectId = insertProject({ orgId, name: brief.title, summary: proposal.scope, ownerName: deliveryLead });
          db.prepare("INSERT INTO portal_milestones(id,project_id,title,status,position,updated_at) VALUES(?,?,?,'Planned',0,?)")
            .run(randomUUID(), projectId, milestone, now());
          updateState(current, 'started', { orgId, projectId, agreement });
          key = log(current, 'started', 'Evolve', 'Your project is ready to open.', 'client', current.proposal_revision);
          audit(actor, orgId, 'project.created', 'project', projectId, { softwareRequestId: current.id, proposalRevision: current.proposal_revision });
          break;
        }
        default: fail(400, 'Choose a valid software request action.');
      }
      const next = get.get(current.id);
      if (key) notify(next, 'software_updated', key);
      audit(actor, next.org_id, 'software_request.' + action, 'software_request', current.id);
      return next;
    });
    return res.json({ request: response(row, { full: true, staffView: true }) });
  }));

  return {
    enabled, client, staff, requesterEmail,
    isChallengeActive: (purpose, token, email) => lookupChallenge(purpose, token)?.email === email,
  };
}
