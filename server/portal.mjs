import express from 'express';
import {
  createHash,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { normalizeServiceCalendar, portalServiceCalendar } from './portal-service-calendar.mjs';
import { portalServiceReport } from './portal-reports.mjs';
import { createSoftwareRequests } from './portal-software-requests.mjs';
import { registerPortalGoogleAuth } from './portal-google-auth.mjs';

const SESSION_TTL_MS = 1000 * 60 * 60 * 12;
const INVITE_TTL_MS = 1000 * 60 * 60 * 72;
const MAX_TEXT = 4000;
const CLIENT_ROLES = new Set(['admin', 'member', 'approver']);
const TICKET_STATUSES = new Set(['Received', 'In progress', 'Waiting for you', 'Waiting for vendor', 'Ready to verify', 'Closed']);
const MILESTONE_STATUSES = new Set(['Planned', 'In progress', 'Awaiting client review', 'Changes requested', 'Accepted', 'Blocked']);
const PROJECT_STATUSES = new Set(['In progress', 'Paused', 'Launched', 'Completed']);
const FEATURE_STATUSES = new Set(['Submitted', 'In review', 'Awaiting approval', 'Planned', 'Delivered', 'Deferred', 'Declined']);
const TICKET_PRIORITIES = new Set(['normal', 'high', 'critical']);
const TICKET_CLASSIFICATIONS = new Set(['delivery_defect', 'warranty', 'managed_support', 'change_request']);

function text(value, max = MAX_TEXT) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function id(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{1,120}$/.test(value) ? value : '';
}

function hash(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}

function passwordHash(password) {
  const salt = randomBytes(16).toString('hex');
  const digest = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${digest}`;
}

function passwordMatches(password, stored) {
  const [scheme, salt, encoded] = String(stored || '').split(':');
  if (scheme !== 'scrypt' || !salt || !encoded || typeof password !== 'string') return false;
  try {
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(encoded, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function safeDate(value) {
  const candidate = text(value, 40);
  if (!candidate) return '';
  const timestamp = Date.parse(candidate);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : '';
}

function safeUrl(value) {
  const candidate = text(value, 1000);
  if (!candidate) return '';
  try {
    const parsed = new URL(candidate);
    return ['https:', 'http:'].includes(parsed.protocol) ? parsed.href : '';
  } catch {
    return '';
  }
}

function cookieValue(req, name) {
  const header = req.get('cookie') || '';
  const match = header.split(';').map(item => item.trim()).find(item => item.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
}

function publicTicket(row, messages = [], options = {}) {
  const summaryOnly = options.summaryOnly === true;
  return {
    id: row.public_id,
    internalId: summaryOnly ? undefined : row.id,
    projectId: row.project_id || null,
    kind: row.kind,
    title: row.title,
    description: summaryOnly ? undefined : row.description,
    impact: summaryOnly ? undefined : row.impact,
    affectedFeature: summaryOnly ? undefined : row.affected_feature,
    affectedSystem: summaryOnly ? undefined : row.affected_system,
    steps: summaryOnly ? undefined : row.reproduction_steps,
    device: summaryOnly ? undefined : row.device_details,
    blockedUsers: summaryOnly ? undefined : row.blocked_users,
    priority: row.priority,
    classification: summaryOnly ? undefined : (row.classification || null),
    status: row.status,
    channel: summaryOnly ? undefined : row.channel,
    sourceReceiptId: summaryOnly ? undefined : (row.source_receipt_id || null),
    receivedAt: row.received_at || row.created_at,
    assignee: row.assignee_name || row.assignee_label || null,
    createdAt: row.created_at,
    updatedAt: [row.created_at, row.closed_at, row.first_response_at, ...messages.map(message => message.created_at)].filter(Boolean).sort().at(-1),
    firstHumanResponseAt: row.first_response_at || null,
    nextUpdateAt: row.next_update_at || null,
    responseDueAt: row.response_due_at || null,
    coverageResumesAt: row.coverage_resumes_at || null,
    supportContact: options.supportContact || null,
    mergedInto: row.merged_into_public_id || null,
    mergedSources: options.mergedSources || [],
    releaseNote: row.release_note || null,
    resolutionSummary: row.resolution_summary || null,
    messages: summaryOnly ? undefined : messages.map(message => ({
      id: message.id,
      body: message.body,
      author: message.author_name || 'Evolve support',
      visibility: message.visibility || 'public',
      createdAt: message.created_at,
    })),
  };
}

function csvCell(value) {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r\n]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function normalizeAction(value) {
  return text(value, 80).replace(/[ -]+/g, '_').toLowerCase();
}

export function createPortal({ db, production = false, notifications, softwareRequests: softwareRequestsEnabled = !production,
  softwarePublicEntry = !production, google, staffAccess, staffRoster = () => [], notifyStaff } = {}) {
  if (!db || typeof db.exec !== 'function') throw new TypeError('createPortal requires a SQLite database');
  db.exec(`
    CREATE TABLE IF NOT EXISTS portal_users (
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
      password_hash TEXT NOT NULL, disabled INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_organizations (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, referral_code TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_memberships (
      user_id TEXT NOT NULL, org_id TEXT NOT NULL, role TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (user_id, org_id), FOREIGN KEY(user_id) REFERENCES portal_users(id), FOREIGN KEY(org_id) REFERENCES portal_organizations(id)
    );
    CREATE TABLE IF NOT EXISTS portal_invites (
      token_hash TEXT PRIMARY KEY, org_id TEXT NOT NULL, email TEXT NOT NULL, name TEXT NOT NULL,
      role TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at TEXT NOT NULL, revoked_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_projects (
      id TEXT PRIMARY KEY, org_id TEXT NOT NULL, name TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'In progress', owner_name TEXT NOT NULL DEFAULT '',
      target_date TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_project_members (
      project_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY(project_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS portal_project_updates (
      id TEXT PRIMARY KEY, project_id TEXT NOT NULL, body TEXT NOT NULL, author_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_project_delivery (
      project_id TEXT PRIMARY KEY REFERENCES portal_projects(id), reason TEXT NOT NULL DEFAULT '',
      next_action TEXT NOT NULL DEFAULT '', next_update TEXT NOT NULL DEFAULT '',
      handover TEXT NOT NULL DEFAULT '', handover_url TEXT NOT NULL DEFAULT '', warranty TEXT NOT NULL DEFAULT '',
      revision INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS portal_milestones (
      id TEXT PRIMARY KEY, project_id TEXT NOT NULL, title TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Planned',
      due_date TEXT, position INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, status_reason TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS portal_project_approvers (
      project_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY(project_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS portal_deliverables (
      id TEXT PRIMARY KEY, milestone_id TEXT NOT NULL, version TEXT NOT NULL, summary TEXT NOT NULL,
      url TEXT NOT NULL DEFAULT '', attachment_key TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'Awaiting client review',
      submitted_by TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_reviews (
      id TEXT PRIMARY KEY, deliverable_id TEXT NOT NULL, decision TEXT NOT NULL, comment TEXT NOT NULL DEFAULT '',
      actor_id TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_tickets (
      id TEXT PRIMARY KEY, public_id TEXT NOT NULL UNIQUE, org_id TEXT NOT NULL, project_id TEXT,
      kind TEXT NOT NULL DEFAULT 'support', title TEXT NOT NULL, description TEXT NOT NULL, impact TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'normal', status TEXT NOT NULL DEFAULT 'Received', channel TEXT NOT NULL DEFAULT 'web',
      requester_id TEXT NOT NULL, assignee_id TEXT, created_at TEXT NOT NULL, first_response_at TEXT,
      next_update_at TEXT, closed_at TEXT, release_note TEXT, resolution_summary TEXT, received_at TEXT,
      response_due_at TEXT, coverage_resumes_at TEXT, assignee_label TEXT NOT NULL DEFAULT '',
      merged_into_id TEXT, source_receipt_id TEXT, classification TEXT NOT NULL DEFAULT 'managed_support', idempotency_key TEXT UNIQUE
    );
    CREATE TABLE IF NOT EXISTS portal_ticket_participants (
      ticket_id TEXT NOT NULL, user_id TEXT NOT NULL, PRIMARY KEY(ticket_id, user_id)
    );
    CREATE TABLE IF NOT EXISTS portal_messages (
      id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL, author_id TEXT NOT NULL, visibility TEXT NOT NULL DEFAULT 'public',
      body TEXT NOT NULL, created_at TEXT NOT NULL, idempotency_key TEXT
    );
    CREATE TABLE IF NOT EXISTS portal_effort (
      id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL, engineer TEXT NOT NULL, minutes INTEGER NOT NULL,
      approved INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_features (
      id TEXT PRIMARY KEY, org_id TEXT NOT NULL, project_id TEXT NOT NULL, title TEXT NOT NULL,
      description TEXT NOT NULL, users TEXT NOT NULL DEFAULT '', impact TEXT NOT NULL DEFAULT '',
      target_date TEXT, status TEXT NOT NULL DEFAULT 'Submitted', decision_reason TEXT NOT NULL DEFAULT '',
      proposed_cost TEXT NOT NULL DEFAULT '', proposed_schedule TEXT NOT NULL DEFAULT '',
      requester_id TEXT NOT NULL, approver_id TEXT, milestone_id TEXT, related_ticket_id TEXT, change_order_ref TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      scope_revision INTEGER NOT NULL DEFAULT 0, idempotency_key TEXT UNIQUE
    );
    CREATE TABLE IF NOT EXISTS portal_feature_decisions (
      id TEXT PRIMARY KEY, feature_id TEXT NOT NULL, decision TEXT NOT NULL, comment TEXT NOT NULL DEFAULT '',
      actor_id TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_feature_scopes (
      id TEXT PRIMARY KEY, feature_id TEXT NOT NULL, status TEXT NOT NULL, proposed_cost TEXT NOT NULL DEFAULT '',
      proposed_schedule TEXT NOT NULL DEFAULT '', milestone_id TEXT, created_at TEXT NOT NULL, actor_id TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portal_feature_messages (
      id TEXT PRIMARY KEY, feature_id TEXT NOT NULL, author_id TEXT NOT NULL, body TEXT NOT NULL,
      created_at TEXT NOT NULL, idempotency_key TEXT,
      UNIQUE (feature_id, idempotency_key)
    );
    CREATE INDEX IF NOT EXISTS portal_feature_message_thread ON portal_feature_messages(feature_id, created_at);
    CREATE TABLE IF NOT EXISTS portal_ticket_merges (
      canonical_ticket_id TEXT NOT NULL, source_ticket_id TEXT NOT NULL, source_public_id TEXT NOT NULL,
      source_channel TEXT NOT NULL, source_received_at TEXT NOT NULL, source_receipt_id TEXT, actor_id TEXT NOT NULL, created_at TEXT NOT NULL,
      PRIMARY KEY(canonical_ticket_id, source_ticket_id)
    );
    CREATE TABLE IF NOT EXISTS portal_service_plans (
      id TEXT PRIMARY KEY, org_id TEXT NOT NULL UNIQUE, plan_name TEXT NOT NULL, coverage_start TEXT,
      coverage_end TEXT, included_hours INTEGER NOT NULL DEFAULT 0, included_visits INTEGER NOT NULL DEFAULT 0,
      timezone TEXT NOT NULL DEFAULT 'Africa/Lagos', coverage_text TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', systems TEXT NOT NULL DEFAULT '[]',
      primary_owner TEXT NOT NULL DEFAULT '', backup_contact TEXT NOT NULL DEFAULT '', calendar_json TEXT NOT NULL DEFAULT '{}',
      active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS portal_audit (
      id INTEGER PRIMARY KEY, actor_id TEXT NOT NULL, org_id TEXT, action TEXT NOT NULL,
      entity TEXT NOT NULL, entity_id TEXT NOT NULL, metadata TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS portal_ticket_org ON portal_tickets(org_id, created_at);
    CREATE INDEX IF NOT EXISTS portal_ticket_project ON portal_tickets(project_id, created_at);
    CREATE INDEX IF NOT EXISTS portal_feature_project ON portal_features(project_id, updated_at);
  `);

  const columns = table => db.prepare('PRAGMA table_info(' + table + ')').all().map(column => column.name);
  if (!columns('portal_milestones').includes('status_reason')) db.exec("ALTER TABLE portal_milestones ADD COLUMN status_reason TEXT NOT NULL DEFAULT ''");
  if (!columns('portal_tickets').includes('received_at')) db.exec("ALTER TABLE portal_tickets ADD COLUMN received_at TEXT");
  if (!columns('portal_tickets').includes('response_due_at')) db.exec("ALTER TABLE portal_tickets ADD COLUMN response_due_at TEXT");
  if (!columns('portal_tickets').includes('coverage_resumes_at')) db.exec("ALTER TABLE portal_tickets ADD COLUMN coverage_resumes_at TEXT");
  if (!columns('portal_tickets').includes('assignee_label')) db.exec("ALTER TABLE portal_tickets ADD COLUMN assignee_label TEXT NOT NULL DEFAULT ''");
  if (!columns('portal_tickets').includes('merged_into_id')) db.exec("ALTER TABLE portal_tickets ADD COLUMN merged_into_id TEXT");
  if (!columns('portal_tickets').includes('source_receipt_id')) db.exec("ALTER TABLE portal_tickets ADD COLUMN source_receipt_id TEXT");
  if (!columns('portal_tickets').includes('classification')) db.exec("ALTER TABLE portal_tickets ADD COLUMN classification TEXT NOT NULL DEFAULT 'managed_support'");
  for (const column of ['affected_feature', 'affected_system', 'reproduction_steps', 'device_details', 'blocked_users']) {
    if (!columns('portal_tickets').includes(column)) db.exec(`ALTER TABLE portal_tickets ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
  }
  if (!columns('portal_messages').includes('idempotency_key')) db.exec("ALTER TABLE portal_messages ADD COLUMN idempotency_key TEXT");
  if (!columns('portal_ticket_merges').includes('source_receipt_id')) db.exec("ALTER TABLE portal_ticket_merges ADD COLUMN source_receipt_id TEXT");
  if (!columns('portal_features').includes('milestone_id')) db.exec("ALTER TABLE portal_features ADD COLUMN milestone_id TEXT");
  if (!columns('portal_features').includes('scope_revision')) db.exec("ALTER TABLE portal_features ADD COLUMN scope_revision INTEGER NOT NULL DEFAULT 0");
  if (!columns('portal_features').includes('idempotency_key')) db.exec("ALTER TABLE portal_features ADD COLUMN idempotency_key TEXT");
  if (!columns('portal_features').includes('related_ticket_id')) db.exec("ALTER TABLE portal_features ADD COLUMN related_ticket_id TEXT");
  if (!columns('portal_features').includes('change_order_ref')) db.exec("ALTER TABLE portal_features ADD COLUMN change_order_ref TEXT NOT NULL DEFAULT ''");
  if (!columns('portal_service_plans').includes('phone')) db.exec("ALTER TABLE portal_service_plans ADD COLUMN phone TEXT NOT NULL DEFAULT ''");
  if (!columns('portal_service_plans').includes('email')) db.exec("ALTER TABLE portal_service_plans ADD COLUMN email TEXT NOT NULL DEFAULT ''");
  if (!columns('portal_service_plans').includes('systems')) db.exec("ALTER TABLE portal_service_plans ADD COLUMN systems TEXT NOT NULL DEFAULT '[]'");
  if (!columns('portal_service_plans').includes('primary_owner')) db.exec("ALTER TABLE portal_service_plans ADD COLUMN primary_owner TEXT NOT NULL DEFAULT ''");
  if (!columns('portal_service_plans').includes('backup_contact')) db.exec("ALTER TABLE portal_service_plans ADD COLUMN backup_contact TEXT NOT NULL DEFAULT ''");
  if (!columns('portal_service_plans').includes('calendar_json')) db.exec("ALTER TABLE portal_service_plans ADD COLUMN calendar_json TEXT NOT NULL DEFAULT '{}'");

  const router = express.Router();
  const staffRouter = express.Router();
  const now = () => new Date().toISOString();
  const getUser = userId => db.prepare('SELECT id,email,name,disabled FROM portal_users WHERE id=?').get(userId);
  const getOrg = orgId => db.prepare('SELECT id,name,referral_code FROM portal_organizations WHERE id=?').get(orgId);
  const membership = (userId, orgId) => db.prepare('SELECT user_id,org_id,role,active FROM portal_memberships WHERE user_id=? AND org_id=? AND active=1').get(userId, orgId);
  const normalizePriority = value => TICKET_PRIORITIES.has(text(value, 30).toLowerCase()) ? text(value, 30).toLowerCase() : 'normal';
  const servicePlanRow = (orgId, includeInactive = false) => db.prepare(
    `SELECT * FROM portal_service_plans WHERE org_id=?${includeInactive ? '' : ' AND active=1'} ORDER BY rowid DESC LIMIT 1`,
  ).get(orgId);
  const servicePlan = row => {
    if (!row) return null;
    let calendar;
    try {
      const storedCalendar = JSON.parse(row.calendar_json || '{}');
      calendar = normalizeServiceCalendar({ timezone: row.timezone || 'Africa/Lagos', ...storedCalendar });
    } catch { calendar = normalizeServiceCalendar({ timezone: row.timezone || 'Africa/Lagos' }); }
    const parts = new Intl.DateTimeFormat('en', { timeZone: calendar.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const local = Object.fromEntries(parts.map(part => [part.type, part.value]));
    const date = [local.year, local.month, local.day].join('-');
    const inTerm = (!row.coverage_start || date >= row.coverage_start.slice(0, 10)) && (!row.coverage_end || date <= row.coverage_end.slice(0, 10));
    return {
      id: row.id, orgId: row.org_id, planName: row.plan_name, coverageStart: row.coverage_start || null,
      coverageEnd: row.coverage_end || null, includedHours: Number(row.included_hours) || 0,
      includedVisits: Number(row.included_visits) || 0, timezone: calendar.timezone, coverageText: row.coverage_text || '',
      phone: row.phone || '', email: row.email || '', systems: (() => { try { return JSON.parse(row.systems || '[]'); } catch { return []; } })(),
      primaryOwner: row.primary_owner || '', backupContact: row.backup_contact || '',
      paymentCleared: Boolean(row.active), active: Boolean(row.active) && inTerm, calendar,
      opensAt: calendar.opensAt, closesAt: calendar.closesAt, workingDays: calendar.workingDays,
      holidays: calendar.holidays, responseMinutes: calendar.responseMinutes,
    };
  };
  const planContact = plan => plan?.primaryOwner || plan?.backupContact || '';
  const ticketTiming = (plan, receivedAt, priority) => {
    if (!plan || !receivedAt) return { dueAt: null, resumesAt: null };
    const result = portalServiceCalendar(plan, receivedAt, priority);
    return { dueAt: result.dueAt || null, resumesAt: result.covered ? null : result.nextOpening || null };
  };
  const audit = (actorId, orgId, action, entity, entityId, metadata = {}) => db.prepare(
    'INSERT INTO portal_audit(actor_id,org_id,action,entity,entity_id,metadata,created_at) VALUES(?,?,?,?,?,?,?)',
  ).run(actorId, orgId || null, action, entity, entityId, JSON.stringify(metadata), now());
  const enqueueNotification = payload => {
    try { notifications?.enqueue(payload); } catch (error) { console.error('Portal notification queue failed:', error?.message || 'unknown'); }
  };

  function sessionToken(req) {
    const authorization = req.get('authorization') || '';
    return authorization.match(/^Bearer\s+([^\s]+)$/i)?.[1] || cookieValue(req, 'evx_portal_session');
  }

  function setSessionCookie(res, token) {
    const secure = production ? '; Secure' : '';
    res.append('Set-Cookie', `evx_portal_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/api/portal; Max-Age=43200${secure}`);
  }

  function clearSessionCookie(res) {
    res.setHeader('Set-Cookie', 'evx_portal_session=; HttpOnly; SameSite=Lax; Path=/api/portal; Max-Age=0');
  }

  function activeSession(req) {
    const token = sessionToken(req);
    const row = token && db.prepare(
      `SELECT s.user_id,s.token_hash,s.expires_at,u.email,u.name,u.disabled
       FROM portal_sessions s JOIN portal_users u ON u.id=s.user_id
       WHERE s.token_hash=? AND s.revoked_at IS NULL`,
    ).get(hash(token));
    if (row && !row.disabled && (!production || !row.email.endsWith('@evolvelabx.test')) && Date.parse(row.expires_at) > Date.now()) return row;
  }

  function authenticate(req, res, next) {
    const row = activeSession(req);
    if (!row) return res.status(401).json({ error: 'Sign in to use the client portal.' });
    req.portalUser = { id: row.user_id, email: row.email, name: row.name };
    req.portalSessionHash = row.token_hash;
    next();
  }

  function currentMembership(req, res, orgId, options = {}) {
    const org = getOrg(orgId);
    const member = org && membership(req.portalUser.id, orgId);
    if (!org || !member) {
      res.status(403).json({ error: 'You do not have access to this organisation.' });
      return null;
    }
    if (options.roles && !options.roles.includes(member.role)) {
      res.status(403).json({ error: 'Your portal role cannot perform this action.' });
      return null;
    }
    return { org, member };
  }

  function projectForOrg(projectId, orgId) {
    return id(projectId) && db.prepare('SELECT * FROM portal_projects WHERE id=? AND org_id=?').get(projectId, orgId);
  }

  function projectIsAssigned(userId, projectId) {
    return Boolean(db.prepare('SELECT 1 FROM portal_project_members WHERE project_id=? AND user_id=?').get(projectId, userId));
  }

  function canSeeProject(userId, projectId, role) {
    return role === 'admin' || projectIsAssigned(userId, projectId);
  }

  function canReceiveProjectUpdate(orgId, userId, path) {
    const projectId = /^\/portal\/projects\/([\w-]+)$/.exec(path)?.[1];
    const member = membership(userId, orgId);
    return Boolean(member && projectForOrg(projectId, orgId) && canSeeProject(userId, projectId, member.role));
  }

  function enqueueProjectUpdate(orgId, projectId, eventKey) {
    const path = '/portal/projects/' + projectId;
    const viewers = db.prepare('SELECT user_id AS userId,role FROM portal_memberships WHERE org_id=? AND active=1').all(orgId);
    for (const viewer of viewers) {
      if (canSeeProject(viewer.userId, projectId, viewer.role)) {
        enqueueNotification({ organizationId: orgId, userId: viewer.userId, kind: 'project_update', key: eventKey, path });
      }
    }
  }

  function canSeeTicket(userId, orgId, ticket, role) {
    if (role === 'admin') return { full: true };
    if (ticket.requester_id === userId || db.prepare('SELECT 1 FROM portal_ticket_participants WHERE ticket_id=? AND user_id=?').get(ticket.id, userId)) return { full: true };
    if (ticket.project_id && projectIsAssigned(userId, ticket.project_id)) return { full: false };
    return null;
  }

  function ticketForOrg(ticketId, orgId) {
    return db.prepare('SELECT t.*, u.name AS assignee_name FROM portal_tickets t LEFT JOIN portal_users u ON u.id=t.assignee_id WHERE t.org_id=? AND (t.id=? OR t.public_id=?)').get(orgId, ticketId, ticketId);
  }

  function projectApprover(userId, projectId, role) {
    return role === 'admin' || (role === 'approver' && projectIsAssigned(userId, projectId)) || Boolean(db.prepare('SELECT 1 FROM portal_project_approvers WHERE project_id=? AND user_id=?').get(projectId, userId));
  }

  function canSeeFeature(userId, feature, role) {
    return canSeeProject(userId, feature.project_id, role) || projectApprover(userId, feature.project_id, role);
  }

  function storeSession(userId) {
    const token = randomBytes(32).toString('base64url');
    const created = now();
    db.prepare('INSERT INTO portal_sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(
      hash(token), userId, new Date(Date.now() + SESSION_TTL_MS).toISOString(), created,
    );
    return token;
  }

  function insertProject({ orgId, name, summary, ownerName, targetDate }) {
    const id = randomUUID();
    const stamp = now();
    db.prepare(`INSERT INTO portal_projects(id,org_id,name,summary,status,owner_name,target_date,created_at,updated_at)
      VALUES(?,?,?,?,'In progress',?,?,?,?)`).run(id, orgId, name, summary, ownerName, safeDate(targetDate) || null, stamp, stamp);
    return id;
  }

  function createSession(userId, res) {
    setSessionCookie(res, storeSession(userId));
  }

  function organizationSummary(userId) {
    return db.prepare(`
      SELECT o.id,o.name,o.referral_code AS referralCode,m.role
      FROM portal_memberships m JOIN portal_organizations o ON o.id=m.org_id
      WHERE m.user_id=? AND m.active=1 ORDER BY o.name
    `).all(userId);
  }

  function readWorkspace(userId, orgId, staff = false) {
    const org = getOrg(orgId);
    const member = membership(userId, orgId);
    if (!org || (!staff && !member)) return null;
    const planRow = servicePlanRow(orgId, staff || member?.role === 'admin');
    const plan = servicePlan(planRow);
    const contact = planContact(plan);
    const projects = db.prepare('SELECT * FROM portal_projects WHERE org_id=? ORDER BY updated_at DESC').all(orgId)
    .filter(project => staff || member?.role === 'admin' || projectIsAssigned(userId, project.id))
    .map(project => {
      const updates = db.prepare('SELECT * FROM portal_project_updates WHERE project_id=? ORDER BY created_at DESC LIMIT 10').all(project.id);
      const milestones = db.prepare('SELECT * FROM portal_milestones WHERE project_id=? ORDER BY position,due_date').all(project.id).map(milestone => {
        const deliverables = db.prepare('SELECT * FROM portal_deliverables WHERE milestone_id=? ORDER BY created_at DESC').all(milestone.id);
        return {
          id: milestone.id, title: milestone.title, status: milestone.status, statusReason: milestone.status_reason || '', dueDate: milestone.due_date || null,
          position: milestone.position, updatedAt: milestone.updated_at,
          deliverables: deliverables.map(deliverable => ({
            id: deliverable.id, version: deliverable.version, summary: deliverable.summary, url: safeUrl(deliverable.url) || null,
            status: deliverable.status, submittedBy: deliverable.submitted_by, createdAt: deliverable.created_at,
            reviews: db.prepare('SELECT r.*,u.name AS actor_name FROM portal_reviews r LEFT JOIN portal_users u ON u.id=r.actor_id WHERE r.deliverable_id=? ORDER BY r.created_at DESC').all(deliverable.id).map(review => ({
              id: review.id, decision: review.decision, comment: review.comment, actor: review.actor_name || 'Evolve', createdAt: review.created_at,
            })),
          })),
        };
      });
      const issues = db.prepare('SELECT t.*, u.name AS assignee_name, merged.public_id AS merged_into_public_id FROM portal_tickets t LEFT JOIN portal_users u ON u.id=t.assignee_id LEFT JOIN portal_tickets merged ON merged.id=t.merged_into_id WHERE t.org_id=? AND t.project_id=? ORDER BY t.created_at DESC').all(orgId, project.id).map(ticket => {
        const messages = db.prepare(`SELECT m.*,u.name AS author_name FROM portal_messages m LEFT JOIN portal_users u ON u.id=m.author_id WHERE m.ticket_id=? ${staff ? '' : "AND m.visibility='public'"} ORDER BY m.created_at`).all(ticket.id);
        const visibility = staff ? { full: true } : canSeeTicket(userId, orgId, ticket, member?.role);
        const mergedSources = visibility?.full ? db.prepare('SELECT source_public_id AS id,source_channel AS channel,source_received_at AS receivedAt,source_receipt_id AS sourceReceiptId,created_at AS mergedAt FROM portal_ticket_merges WHERE canonical_ticket_id=? ORDER BY created_at').all(ticket.id) : [];
        return visibility ? publicTicket(ticket, visibility.full ? messages : [], { summaryOnly: !visibility.full, supportContact: contact, mergedSources }) : null;
      }).filter(Boolean);
      return {
        id: project.id, name: project.name, summary: project.summary, status: project.status, ownerName: project.owner_name,
        delivery: db.prepare(`SELECT reason,next_action AS nextAction,next_update AS nextUpdate,handover,
          handover_url AS handoverUrl,warranty,revision FROM portal_project_delivery WHERE project_id=?`).get(project.id) || null,
        ...(staff && { originatingRequest: db.prepare('SELECT reference,agreement FROM portal_software_requests WHERE project_id=?').get(project.id) || null }),
        canApprove: !staff && projectApprover(userId, project.id, member?.role),
        targetDate: project.target_date || null, createdAt: project.created_at, updatedAt: project.updated_at,
        lastUpdate: updates[0] ? { body: updates[0].body, author: updates[0].author_name, createdAt: updates[0].created_at } : null,
        updates: updates.map(update => ({ id: update.id, body: update.body, author: update.author_name, createdAt: update.created_at })),
        milestones, issues,
      };
    });
    const tickets = db.prepare('SELECT t.*,u.name AS assignee_name, merged.public_id AS merged_into_public_id FROM portal_tickets t LEFT JOIN portal_users u ON u.id=t.assignee_id LEFT JOIN portal_tickets merged ON merged.id=t.merged_into_id WHERE t.org_id=? ORDER BY t.created_at DESC').all(orgId).map(ticket => {
      const messages = db.prepare(`SELECT m.*,u.name AS author_name FROM portal_messages m LEFT JOIN portal_users u ON u.id=m.author_id WHERE m.ticket_id=? ${staff ? '' : "AND m.visibility='public'"} ORDER BY m.created_at`).all(ticket.id);
      const visibility = staff ? { full: true } : canSeeTicket(userId, orgId, ticket, member?.role);
      const mergedSources = visibility?.full ? db.prepare('SELECT source_public_id AS id,source_channel AS channel,source_received_at AS receivedAt,source_receipt_id AS sourceReceiptId,created_at AS mergedAt FROM portal_ticket_merges WHERE canonical_ticket_id=? ORDER BY created_at').all(ticket.id) : [];
      return visibility ? publicTicket(ticket, visibility.full ? messages : [], { summaryOnly: !visibility.full, supportContact: contact, mergedSources }) : null;
    }).filter(Boolean);
    const features = db.prepare(`SELECT f.*,p.name AS project_name,t.public_id AS related_public_id
      FROM portal_features f JOIN portal_projects p ON p.id=f.project_id
      LEFT JOIN portal_tickets t ON t.id=f.related_ticket_id AND t.org_id=f.org_id
      WHERE f.org_id=? ORDER BY f.updated_at DESC`).all(orgId)
      .filter(feature => staff || canSeeFeature(userId, feature, member?.role))
      .map(feature => ({
      id: feature.id, projectId: feature.project_id, projectName: feature.project_name, title: feature.title, description: feature.description,
      users: feature.users, impact: feature.impact, targetDate: feature.target_date || null, status: feature.status,
      decisionReason: feature.decision_reason || '', proposedCost: feature.proposed_cost || '', proposedSchedule: feature.proposed_schedule || '',
      requesterId: feature.requester_id, approverId: feature.approver_id || null, milestoneId: feature.milestone_id || null, relatedTicketId: feature.related_public_id || null, changeOrderRef: feature.change_order_ref || '', scopeRevision: Number(feature.scope_revision) || 0, createdAt: feature.created_at, updatedAt: feature.updated_at,
      messages: db.prepare('SELECT m.id,m.body,COALESCE(u.name,\'Evolve delivery\') AS author,m.created_at AS createdAt FROM portal_feature_messages m LEFT JOIN portal_users u ON u.id=m.author_id WHERE m.feature_id=? ORDER BY m.created_at,m.rowid').all(feature.id),
      decisions: db.prepare('SELECT d.*,u.name AS actor_name FROM portal_feature_decisions d LEFT JOIN portal_users u ON u.id=d.actor_id WHERE d.feature_id=? ORDER BY d.created_at DESC').all(feature.id).map(decision => ({
        id: decision.id, decision: decision.decision, comment: decision.comment, actor: decision.actor_name || 'Evolve', createdAt: decision.created_at,
      })),
    }));
    const canViewReport = staff || member?.role === 'admin';
    const monthlyReport = plan && canViewReport ? portalServiceReport(db, org, plan).summary : null;
    const members = (staff || member?.role === 'admin') ? db.prepare('SELECT u.id,u.name,u.email,m.role,m.active FROM portal_memberships m JOIN portal_users u ON u.id=m.user_id WHERE m.org_id=? ORDER BY u.name').all(orgId).map(person => ({
      id: person.id, name: person.name, email: person.email, role: person.role, active: Boolean(person.active),
      projectIds: db.prepare('SELECT pm.project_id AS id FROM portal_project_members pm JOIN portal_projects p ON p.id=pm.project_id WHERE pm.user_id=? AND p.org_id=?').all(person.id, orgId).map(project => project.id),
    })) : [];
    return {
      user: staff ? null : (() => { const user = getUser(userId); return user ? { id: user.id, name: user.name, email: user.email } : null; })(),
      organization: { id: org.id, name: org.name, role: member?.role || 'staff', referralCode: org.referral_code },
      projects, tickets, features, members,
      notificationDelivery: staff ? notifications?.counts(orgId) || null : undefined,
      canUseManagedSupport: Boolean(plan?.active),
      servicePlan: plan ? {
        ...plan,
        status: plan.active ? 'Active' : 'Inactive',
        ...monthlyReport?.termUsage,
        monthlyReport,
        availability: plan.active ? portalServiceCalendar(plan, now(), 'normal') : null,
        reportUrl: !staff && canViewReport ? `/api/portal/reports/${encodeURIComponent(org.id)}` : undefined,
      } : null,
      referralCode: org.referral_code,
    };
  }

  function insertMessage(ticketId, authorId, body, visibility = 'public', idempotencyKey = null) {
    const messageId = randomUUID();
    db.prepare('INSERT INTO portal_messages(id,ticket_id,author_id,visibility,body,created_at,idempotency_key) VALUES(?,?,?,?,?,?,?)').run(messageId, ticketId, authorId, visibility, text(body), now(), idempotencyKey);
    return messageId;
  }

  function withTransaction(callback) {
    db.exec('BEGIN');
    try {
      const result = callback();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch {}
      throw error;
    }
  }

  function actionError(res, error) {
    if (error?.status) return res.status(error.status).json({ error: error.message });
    console.error('Portal action failed:', error?.message || 'unknown');
    return res.status(500).json({ error: 'The portal could not save this action.' });
  }

  function requireFields(body, fields) {
    for (const field of fields) if (!text(body[field])) {
      const error = new Error(`Complete ${field.replaceAll('_', ' ')}.`);
      error.status = 400;
      throw error;
    }
  }

  function actorIdempotencyKey(actor, value) {
    const candidate = text(value, 180);
    return candidate ? `${actor}:${candidate}` : '';
  }

  function featureScopeRevision(feature) {
    return Number(feature?.scope_revision) || 0;
  }

  function saveTicketDetails(ticketId, body) {
    db.prepare('UPDATE portal_tickets SET affected_feature=?,affected_system=?,reproduction_steps=?,device_details=?,blocked_users=? WHERE id=?')
      .run(text(body.affectedFeature, 200), text(body.affectedSystem, 200), text(body.steps), text(body.device, 500), text(body.blockedUsers, 500), ticketId);
  }

  function postFeatureReply(body, orgId, actor, member, res) {
    requireFields(body, ['featureId', 'message']);
    const feature = db.prepare('SELECT * FROM portal_features WHERE id=? AND org_id=?').get(body.featureId, orgId);
    if (!feature || (member && !canSeeFeature(actor, feature, member.role))) {
      throw Object.assign(new Error('Feature request not found.'), { status: 404 });
    }
    const key = actorIdempotencyKey(actor, body.idempotencyKey || body.requestId);
    if (key) {
      const previous = db.prepare('SELECT id FROM portal_feature_messages WHERE feature_id=? AND idempotency_key=?').get(feature.id, key);
      if (previous) return res.json({ message: previous, duplicate: true });
    }
    const messageId = randomUUID();
    const timestamp = now();
    withTransaction(() => {
      db.prepare('INSERT INTO portal_feature_messages(id,feature_id,author_id,body,created_at,idempotency_key) VALUES(?,?,?,?,?,?)')
        .run(messageId, feature.id, actor, text(body.message), timestamp, key || null);
      db.prepare('UPDATE portal_features SET updated_at=? WHERE id=?').run(timestamp, feature.id);
      audit(actor, orgId, 'feature.replied', 'feature', feature.id);
      if (!member) enqueueNotification({ organizationId: orgId, userId: feature.requester_id, kind: 'feature_reply', key: messageId, path: '/portal/features/' + feature.id });
    });
    return res.status(201).json({ message: { id: messageId } });
  }

  function clientAction(req, res) {
    const body = req.body || {};
    const orgId = id(body.orgId);
    const auth = currentMembership(req, res, orgId);
    if (!auth) return;
    const { org, member } = auth;
    const action = normalizeAction(body.action);
    const actor = req.portalUser.id;
    try {
      if (['invite_user', 'revoke_membership', 'assign_project_member'].includes(action)) {
        if (member.role !== 'admin') throw Object.assign(new Error('Only a client administrator can manage workspace access.'), { status: 403 });
        if (action === 'invite_user' && body.role === 'admin') throw Object.assign(new Error('Contact Evolve to add a client administrator.'), { status: 403 });
        if (action !== 'invite_user' && membership(body.userId, org.id)?.role === 'admin') {
          throw Object.assign(new Error('Evolve manages client administrator access.'), { status: 403 });
        }
        return staffAction(req, res, actor);
      }
      if (['create_ticket', 'create_support', 'create_bug', 'report_issue', 'get_support'].includes(action)) {
        requireFields(body, ['title', 'description', 'impact']);
        if (action === 'report_issue') requireFields({ ...body, 'affected feature': body.affectedFeature }, ['affected feature']);
        if (action === 'get_support') requireFields({ ...body, 'affected system': body.affectedSystem }, ['affected system']);
        const project = body.projectId ? projectForOrg(body.projectId, org.id) : null;
        if (body.projectId && !project) throw Object.assign(new Error('That project is not available.'), { status: 404 });
        if (['create_bug', 'report_issue'].includes(action) && !project) throw Object.assign(new Error('Choose the project affected by this bug.'), { status: 400 });
        if (action === 'get_support' && project) throw Object.assign(new Error('Use a project issue for project work.'), { status: 400 });
        const plan = servicePlan(servicePlanRow(org.id));
        if (!project && !plan?.active) throw Object.assign(new Error('Support is not active for this organisation.'), { status: 403 });
        if (!project && body.affectedSystem && plan?.systems?.length && !plan.systems.includes(body.affectedSystem)) {
          throw Object.assign(new Error('Choose a covered system from the service plan.'), { status: 400 });
        }
        if (project && member.role !== 'admin' && !projectIsAssigned(actor, project.id)) throw Object.assign(new Error('You are not assigned to this project.'), { status: 403 });
        const key = actorIdempotencyKey(actor, body.idempotencyKey || body.requestId || body.sourceReceiptId);
        if (key) {
          const duplicate = db.prepare('SELECT public_id FROM portal_tickets WHERE org_id=? AND idempotency_key=?').get(org.id, key);
          if (duplicate) return res.status(200).json({ ticket: { id: duplicate.public_id }, duplicate: true });
        }
        const ticketId = randomUUID();
        const publicId = `EVX-${randomBytes(4).toString('hex').toUpperCase()}`;
        const priority = normalizePriority(body.priority);
        const kind = action === 'create_bug' || action === 'report_issue' || (action === 'create_ticket' && project) ? 'bug' : 'support';
        const classification = kind === 'bug' ? 'delivery_defect' : 'managed_support';
        const receivedAt = now();
        const timing = ticketTiming(plan, receivedAt, priority);
        const initialOwner = priority === 'critical' ? planContact(plan) : '';
        withTransaction(() => {
          db.prepare('INSERT INTO portal_tickets(id,public_id,org_id,project_id,kind,title,description,impact,priority,status,channel,requester_id,created_at,received_at,response_due_at,coverage_resumes_at,assignee_label,source_receipt_id,classification,idempotency_key) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
            ticketId, publicId, org.id, project?.id || null, kind, text(body.title, 200), text(body.description), text(body.impact, 1000), priority, 'Received', 'web', actor, receivedAt, receivedAt, timing.dueAt, timing.resumesAt, initialOwner, null, classification, key || null,
          );
          saveTicketDetails(ticketId, body);
          db.prepare('INSERT OR IGNORE INTO portal_ticket_participants(ticket_id,user_id) VALUES(?,?)').run(ticketId, actor);
          if (text(body.message)) insertMessage(ticketId, actor, body.message, 'public');
          audit(actor, org.id, kind === 'bug' ? 'bug.created' : 'ticket.created', 'ticket', ticketId, { publicId, projectId: project?.id || null });
          if (priority === 'critical') notifyStaff?.(actor, 'portal.critical_ticket', [org.id, publicId].join('/'));
          enqueueNotification({ organizationId: org.id, userId: actor, kind: 'ticket_received', key: ticketId, path: '/portal/tickets/' + publicId });
        });
        return res.status(201).json({ ticket: {
          id: publicId, internalId: ticketId, status: 'Received', projectId: project?.id || null,
          priority, classification, responseDueAt: timing.dueAt, coverageResumesAt: timing.resumesAt, assignee: initialOwner || null,
        } });
      }
      if (['reply_ticket', 'reply_bug'].includes(action)) {
        const message = text(body.message || body.body);
        requireFields(body, ['ticketId']);
        if (!message) throw Object.assign(new Error('Complete message.'), { status: 400 });
        const ticket = ticketForOrg(body.ticketId, org.id);
        if (!ticket) throw Object.assign(new Error('Ticket not found.'), { status: 404 });
        if (!canSeeTicket(actor, org.id, ticket, member.role)?.full) throw Object.assign(new Error('You are not a participant on this ticket.'), { status: 403 });
        const key = actorIdempotencyKey(actor, body.idempotencyKey || body.requestId);
        if (key) {
          const previous = db.prepare('SELECT id FROM portal_messages WHERE ticket_id=? AND author_id=? AND idempotency_key=?').get(ticket.id, actor, key);
          if (previous) return res.json({ message: previous, duplicate: true });
        }
        if (ticket.status === 'Closed') throw Object.assign(new Error('Reopen the ticket before replying.'), { status: 409 });
        let messageId;
        withTransaction(() => {
          messageId = insertMessage(ticket.id, actor, message, 'public', key || null);
          audit(actor, org.id, 'ticket.replied', 'ticket', ticket.id);
        });
        return res.status(201).json({ message: { id: messageId } });
      }
      if (action === 'reopen_ticket') {
        requireFields(body, ['ticketId', 'message']);
        const ticket = ticketForOrg(body.ticketId, org.id);
        if (!ticket) throw Object.assign(new Error('Ticket not found.'), { status: 404 });
        if (!canSeeTicket(actor, org.id, ticket, member.role)?.full) throw Object.assign(new Error('You are not a participant on this ticket.'), { status: 403 });
        if (!['Closed', 'Ready to verify'].includes(ticket.status)) throw Object.assign(new Error('Only a resolved request can be reopened.'), { status: 409 });
        if (ticket.merged_into_id) throw Object.assign(new Error('Open the primary ticket to continue this conversation.'), { status: 409 });
        withTransaction(() => {
          db.prepare('UPDATE portal_tickets SET status=\'In progress\',closed_at=NULL WHERE id=?').run(ticket.id);
          const messageId = insertMessage(ticket.id, actor, body.message);
          audit(actor, org.id, 'ticket.reopened', 'ticket', ticket.id, { messageId });
        });
        return res.json({ ticket: { id: ticket.public_id, status: 'In progress' } });
      }
      if (['verify_ticket', 'confirm_resolution'].includes(action)) {
        requireFields(body, ['ticketId']);
        const ticket = ticketForOrg(body.ticketId, org.id);
        if (!ticket) throw Object.assign(new Error('Ticket not found.'), { status: 404 });
        if (!canSeeTicket(actor, org.id, ticket, member.role)?.full) throw Object.assign(new Error('You are not a participant on this ticket.'), { status: 403 });
        if (!['Ready to verify', 'Closed'].includes(ticket.status)) throw Object.assign(new Error('This ticket is not ready for verification.'), { status: 409 });
        db.prepare('UPDATE portal_tickets SET status=\'Closed\',closed_at=? WHERE id=?').run(now(), ticket.id);
        if (text(body.message)) insertMessage(ticket.id, actor, body.message, 'public');
        audit(actor, org.id, 'ticket.verified', 'ticket', ticket.id);
        return res.json({ ticket: { id: ticket.public_id, status: 'Closed' } });
      }
      if (['request_feature', 'create_feature'].includes(action)) {
        requireFields(body, ['projectId', 'title', 'description']);
        const project = projectForOrg(body.projectId, org.id);
        if (!project) throw Object.assign(new Error('That project is not available.'), { status: 404 });
        if (member.role !== 'admin' && !projectIsAssigned(actor, project.id)) throw Object.assign(new Error('You are not assigned to this project.'), { status: 403 });
        if (action === 'request_feature') requireFields(body, ['users']);
        const key = actorIdempotencyKey(actor, body.idempotencyKey || body.requestId);
        if (key) {
          const duplicate = db.prepare('SELECT id,project_id,status FROM portal_features WHERE org_id=? AND requester_id=? AND idempotency_key=?').get(org.id, actor, key);
          if (duplicate) return res.status(200).json({ feature: { id: duplicate.id, projectId: duplicate.project_id, status: duplicate.status }, duplicate: true });
        }
        const featureId = randomUUID();
        withTransaction(() => {
          db.prepare('INSERT INTO portal_features(id,org_id,project_id,title,description,users,impact,target_date,status,requester_id,created_at,updated_at,scope_revision,idempotency_key) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
            featureId, org.id, project.id, text(body.title, 200), text(body.description), text(body.users, 500), text(body.impact, 1000), safeDate(body.targetDate) || null, 'Submitted', actor, now(), now(), 0, key || null,
          );
          audit(actor, org.id, 'feature.requested', 'feature', featureId, { projectId: project.id });
          notifyStaff?.(actor, 'portal.feature_requested', [org.id, featureId].join('/'));
        });
        return res.status(201).json({ feature: { id: featureId, projectId: project.id, status: 'Submitted', scopeRevision: 0 } });
      }
      if (action === 'reply_feature') return postFeatureReply(body, org.id, actor, member, res);
      if (['approve_feature', 'request_feature_changes'].includes(action)) {
        requireFields(body, ['featureId']);
        const feature = db.prepare('SELECT * FROM portal_features WHERE id=? AND org_id=?').get(body.featureId, org.id);
        if (!feature) throw Object.assign(new Error('Feature request not found.'), { status: 404 });
        if (!projectApprover(actor, feature.project_id, member.role)) throw Object.assign(new Error('Only the project approver can decide this request.'), { status: 403 });
        if (feature.status !== 'Awaiting approval') throw Object.assign(new Error('This feature is not awaiting an approval decision.'), { status: 409 });
        const expectedRevision = body.scopeRevision ?? body.expectedRevision;
        if (action === 'approve_feature' && expectedRevision == null && (feature.proposed_cost || feature.proposed_schedule)) {
          throw Object.assign(new Error('Reload the latest proposal before approving its terms.'), { status: 409 });
        }
        if (expectedRevision != null && Number(expectedRevision) !== featureScopeRevision(feature)) throw Object.assign(new Error('This scope changed while you were reviewing it. Reload the latest proposal before deciding.'), { status: 409 });
        const decision = action === 'approve_feature' ? 'approved' : 'changes_requested';
        const comment = text(body.comment);
        if (decision === 'approved' && (feature.proposed_cost || feature.proposed_schedule) && body.approval !== true) throw Object.assign(new Error('Confirm approval of the proposed scope, cost and schedule.'), { status: 400 });
        const nextStatus = decision === 'approved' ? 'Planned' : 'In review';
        const decisionId = randomUUID();
        const nextRevision = featureScopeRevision(feature) + 1;
        withTransaction(() => {
          db.prepare('UPDATE portal_features SET status=?,approver_id=?,scope_revision=?,updated_at=? WHERE id=?').run(nextStatus, actor, nextRevision, now(), feature.id);
          db.prepare('INSERT INTO portal_feature_decisions(id,feature_id,decision,comment,actor_id,created_at) VALUES(?,?,?,?,?,?)').run(decisionId, feature.id, decision, comment, actor, now());
          db.prepare('INSERT INTO portal_feature_scopes(id,feature_id,status,proposed_cost,proposed_schedule,milestone_id,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(), feature.id, nextStatus, feature.proposed_cost || '', feature.proposed_schedule || '', feature.milestone_id || null, now(), actor);
          enqueueNotification({ organizationId: org.id, userId: feature.requester_id, kind: 'feature_decision', key: decisionId, path: '/portal/features/' + feature.id });
          audit(actor, org.id, `feature.${decision}`, 'feature', feature.id);
        });
        return res.json({ feature: { id: feature.id, status: nextStatus, scopeRevision: nextRevision, milestoneId: feature.milestone_id || null } });
      }
      if (['approve_deliverable', 'request_deliverable_changes'].includes(action)) {
        requireFields(body, ['deliverableId']);
        if (action === 'request_deliverable_changes') requireFields(body, ['comment']);
        const deliverable = db.prepare('SELECT d.*,m.project_id,p.org_id FROM portal_deliverables d JOIN portal_milestones m ON m.id=d.milestone_id JOIN portal_projects p ON p.id=m.project_id WHERE d.id=? AND p.org_id=?').get(body.deliverableId, org.id);
        if (!deliverable) throw Object.assign(new Error('Deliverable not found.'), { status: 404 });
        if (!projectApprover(actor, deliverable.project_id, member.role)) throw Object.assign(new Error('Only the project approver can decide this deliverable.'), { status: 403 });
        if (deliverable.status !== 'Awaiting client review') throw Object.assign(new Error('This deliverable version has already been decided. Submit a new version after changes are requested.'), { status: 409 });
        const decision = action === 'approve_deliverable' ? 'accepted' : 'changes_requested';
        const status = decision === 'accepted' ? 'Accepted' : 'Changes requested';
        withTransaction(() => {
          db.prepare('UPDATE portal_deliverables SET status=? WHERE id=?').run(status, deliverable.id);
          db.prepare('UPDATE portal_milestones SET status=?,updated_at=? WHERE id=?').run(status, now(), deliverable.milestone_id);
          db.prepare('INSERT INTO portal_reviews(id,deliverable_id,decision,comment,actor_id,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), deliverable.id, decision, text(body.comment), actor, now());
          const recipients = db.prepare(`SELECT DISTINCT m.user_id FROM portal_memberships m
            WHERE m.org_id=? AND m.active=1 AND (m.role IN ('admin','approver') OR m.user_id IN (SELECT user_id FROM portal_project_approvers WHERE project_id=?))`).all(org.id, deliverable.project_id);
          for (const recipient of recipients) enqueueNotification({ organizationId: org.id, userId: recipient.user_id, kind: 'deliverable_decision', key: deliverable.id + ':' + decision, path: '/portal/projects/' + deliverable.project_id });
          if (decision === 'changes_requested') notifyStaff?.(actor, 'client.changes_requested', [org.id,deliverable.project_id,deliverable.milestone_id,deliverable.id].join('/'));
          audit(actor, org.id, `deliverable.${decision}`, 'deliverable', deliverable.id);
        });
        return res.json({ deliverable: { id: deliverable.id, status } });
      }
      throw Object.assign(new Error('Unknown portal action.'), { status: 400 });
    } catch (error) {
      return actionError(res, error);
    }
  }

  router.post('/login', (req, res) => {
    const email = text(req.body?.email, 200).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = db.prepare('SELECT * FROM portal_users WHERE email=? AND disabled=0').get(email);
    if (production && email.endsWith('@evolvelabx.test')) return res.status(401).json({ error: 'Email or password is incorrect.' });
    if (!user || !passwordMatches(password, user.password_hash)) return res.status(401).json({ error: 'Email or password is incorrect.' });
    createSession(user.id, res);
    return res.json({ user: { id: user.id, name: user.name, email: user.email }, organizations: organizationSummary(user.id) });
  });

  router.post('/invite/accept', (req, res) => {
    const token = text(req.body?.token, 200);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!token) return res.status(400).json({ error: 'Use an invitation token.' });
    const invite = db.prepare('SELECT * FROM portal_invites WHERE token_hash=? AND used_at IS NULL').get(hash(token));
    if (!invite || Date.parse(invite.expires_at) <= Date.now()) return res.status(400).json({ error: 'That invitation is invalid or expired.' });
    if (production && invite.email.endsWith('@evolvelabx.test')) return res.status(400).json({ error: 'That invitation is unavailable.' });
    const existing = db.prepare('SELECT id,name,password_hash FROM portal_users WHERE email=?').get(invite.email);
    let existingCredential = false;
    if (existing) {
      const activeSession = sessionToken(req) && db.prepare('SELECT user_id,expires_at FROM portal_sessions WHERE token_hash=? AND revoked_at IS NULL').get(hash(sessionToken(req)));
      const sessionMatches = activeSession?.user_id === existing.id && Date.parse(activeSession.expires_at) > Date.now();
      const credentialMatches = passwordMatches(req.body?.currentPassword || password, existing.password_hash);
      if (!sessionMatches && !credentialMatches) return res.status(403).json({ error: 'Sign in as this existing account or provide its current password before accepting another invitation.' });
      existingCredential = true;
    } else if (password.length < 10) {
      return res.status(400).json({ error: 'Use a password of at least 10 characters for a new account.' });
    }
    try {
      const userId = existing?.id || randomUUID();
      withTransaction(() => {
        if (existing) db.prepare('UPDATE portal_users SET disabled=0 WHERE id=?').run(userId);
        else db.prepare('INSERT INTO portal_users(id,email,name,password_hash,created_at) VALUES(?,?,?,?,?)').run(userId, invite.email, invite.name, passwordHash(password), now());
        db.prepare('INSERT INTO portal_memberships(user_id,org_id,role,active) VALUES(?,?,?,1) ON CONFLICT(user_id,org_id) DO UPDATE SET role=excluded.role,active=1').run(userId, invite.org_id, invite.role);
        db.prepare('UPDATE portal_invites SET used_at=? WHERE token_hash=?').run(now(), hash(token));
        audit(userId, invite.org_id, 'membership.accepted', 'membership', `${userId}:${invite.org_id}`);
      });
      createSession(userId, res);
      return res.status(201).json({ user: { id: userId, name: existingCredential ? existing.name : invite.name, email: invite.email }, organizations: organizationSummary(userId), organizationId: invite.org_id });
    } catch (error) {
      return actionError(res, error);
    }
  });

  router.post('/logout', authenticate, (req, res) => {
    db.prepare('UPDATE portal_sessions SET revoked_at=? WHERE token_hash=?').run(now(), req.portalSessionHash);
    clearSessionCookie(res);
    res.status(204).end();
  });

  router.post('/demo', (req, res) => {
    const host = String(req.ip || req.socket.remoteAddress || '');
    if (production || !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(host)) return res.status(404).json({ error: 'Not found.' });
    const demoId = randomBytes(4).toString('hex');
    const email = `demo+${demoId}@evolvelabx.test`;
    const password = `EvolveDemo-${randomBytes(12).toString('base64url')}!`;
    const userId = randomUUID();
    const orgId = randomUUID();
    const projectId = randomUUID();
    const milestoneIds = [randomUUID(), randomUUID(), randomUUID()];
    const ticketId = randomUUID();
    const featureId = randomUUID();
    const created = now();
    const referralCode = `EVX-${randomBytes(5).toString('hex').toUpperCase()}`;
    try {
      withTransaction(() => {
        db.prepare('INSERT INTO portal_users(id,email,name,password_hash,created_at) VALUES(?,?,?,?,?)').run(userId, email, 'Demo Client', passwordHash(password), created);
        db.prepare('INSERT INTO portal_organizations(id,name,referral_code,created_at) VALUES(?,?,?,?)').run(orgId, 'Acme Operations', referralCode, created);
        db.prepare('INSERT INTO portal_memberships(user_id,org_id,role,active) VALUES(?,?,?,1)').run(userId, orgId, 'admin');
        db.prepare('INSERT INTO portal_projects(id,org_id,name,summary,status,owner_name,target_date,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)').run(projectId, orgId, 'Operations workspace', 'A connected workspace for the Acme operations team.', 'In progress', 'Evolve delivery', '2026-12-18', created, created);
        const milestones = [['Discovery and blueprint', 'Accepted', '2026-12-05'], ['Workflow build', 'In progress', '2026-12-12'], ['Client review', 'Awaiting client review', '2026-12-18']];
        milestones.forEach(([title, status, dueDate], index) => db.prepare('INSERT INTO portal_milestones(id,project_id,title,status,due_date,position,updated_at) VALUES(?,?,?,?,?,?,?)').run(milestoneIds[index], projectId, title, status, dueDate, index, created));
        db.prepare('INSERT INTO portal_project_updates(id,project_id,body,author_name,created_at) VALUES(?,?,?,?,?)').run(randomUUID(), projectId, 'The workflow build is moving into review this week.', 'Evolve delivery', created);
        db.prepare('INSERT INTO portal_tickets(id,public_id,org_id,project_id,kind,title,description,impact,priority,status,channel,requester_id,created_at,next_update_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(ticketId, `EVX-DEMO-${randomBytes(3).toString('hex').toUpperCase()}`, orgId, projectId, 'bug', 'Export button needs a second click', 'The export control does not respond on the first tap on mobile.', 'One finance user is blocked from downloading the report.', 'normal', 'Ready to verify', 'web', userId, created, new Date(Date.now() + 86400000).toISOString());
        db.prepare('INSERT INTO portal_messages(id,ticket_id,author_id,visibility,body,created_at) VALUES(?,?,?,?,?,?)').run(randomUUID(), ticketId, userId, 'public', 'The fix is ready for you to verify on mobile.', created);
        db.prepare('INSERT INTO portal_features(id,org_id,project_id,title,description,users,impact,target_date,status,requester_id,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(featureId, orgId, projectId, 'Add a weekly performance snapshot', 'Let managers see a simple weekly summary on the home screen.', 'Operations managers', 'Makes recurring reviews faster.', '2027-01-08', 'In review', userId, created, created);
        db.prepare('INSERT INTO portal_service_plans(id,org_id,plan_name,coverage_start,coverage_end,included_hours,included_visits,timezone,coverage_text) VALUES(?,?,?,?,?,?,?,?,?)').run(randomUUID(), orgId, 'Growth', '2026-12-01', '2027-01-01', 14, 1, 'Africa/Lagos', 'Weekdays, 09:00–18:00 WAT');
        audit(userId, orgId, 'demo.created', 'organization', orgId);
      });
      createSession(userId, res);
      return res.status(201).json({ email, password, organizationId: orgId, referralCode });
    } catch (error) {
      return actionError(res, error);
    }
  });

  const softwareRequests = createSoftwareRequests({
    db, enabled: softwareRequestsEnabled, production, notifications, authenticate, membership, organizationSummary, hash, passwordHash,
    storeSession, setSessionCookie, withTransaction, audit, insertProject, getOrg, staffActor,
  });
  router.use(softwareRequests.client);
  staffRouter.use('/software-requests', softwareRequests.staff);

  const googleAuth = registerPortalGoogleAuth(router, {
    db, production, authenticate, activeSession, cookieValue, hash, createSession, withTransaction, audit, softwareRequestsEnabled,
  }, google);

  router.get('/config', (req, res) => {
    const host = String(req.ip || req.socket.remoteAddress || '');
    res.json({
      demoAvailable: !production && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(host),
      softwareRequests: softwareRequests.enabled, softwarePublicEntry: softwareRequests.enabled && softwarePublicEntry,
      ...(googleAuth.enabled && { googleSignIn: true }),
    });
  });

  router.get('/session', authenticate, (req, res) => res.json({
    user: req.portalUser,
    organizations: organizationSummary(req.portalUser.id),
  }));

  function readAccount(userId, sessionHash) {
    const { id, name, email, password_hash: passwordHash } = db.prepare(
      'SELECT id,name,email,password_hash FROM portal_users WHERE id=?',
    ).get(userId);
    const sessions = db.prepare(`
      SELECT MAX(CASE WHEN token_hash=? THEN created_at END) AS signedInAt,
             COUNT(CASE WHEN token_hash<>? THEN 1 END) AS otherCount
      FROM portal_sessions
      WHERE user_id=? AND revoked_at IS NULL AND expires_at>?
    `).get(sessionHash, sessionHash, userId, now());
    return {
      user: { id, name, email },
      notifications: notifications?.getPreferences?.(userId) ?? { projectUpdates: true, supportReplies: true },
      sessions,
      ...(!passwordHash && { hasPassword: false }),
      ...(googleAuth.enabled && { googleConnected: googleAuth.isLinked(userId) }),
    };
  }

  const accountRouter = express.Router();
  accountRouter.use(authenticate);
  accountRouter.get('/', (req, res) => res.json(readAccount(req.portalUser.id, req.portalSessionHash)));
  accountRouter.post('/profile', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 120 || /[\u0000-\u001F\u007F]/.test(name)) {
      return res.status(400).json({ error: 'Enter a display name of 1 to 120 characters.' });
    }
    const { id } = req.portalUser;
    try {
      withTransaction(() => {
        db.prepare('UPDATE portal_users SET name=? WHERE id=?').run(name, id);
        audit(id, null, 'account.profile_updated', 'user', id);
      });
      return res.json(readAccount(id, req.portalSessionHash));
    } catch (error) { return actionError(res, error); }
  });
  accountRouter.post('/notifications', (req, res) => {
    const { projectUpdates, supportReplies } = req.body || {};
    if (typeof projectUpdates !== 'boolean' || typeof supportReplies !== 'boolean') {
      return res.status(400).json({ error: 'Choose a setting for both email preferences.' });
    }
    if (!notifications?.setPreferences) return res.status(503).json({ error: 'Email preferences are unavailable.' });
    const { id } = req.portalUser;
    try {
      withTransaction(() => {
        notifications.setPreferences(id, { projectUpdates, supportReplies });
        audit(id, null, 'account.email_preferences_updated', 'user', id);
      });
      return res.json(readAccount(id, req.portalSessionHash));
    } catch (error) { return actionError(res, error); }
  });
  accountRouter.post('/sessions/revoke-others', (req, res) => {
    const { id } = req.portalUser;
    try {
      withTransaction(() => {
        const at = now();
        const { changes } = db.prepare('UPDATE portal_sessions SET revoked_at=? WHERE user_id=? AND token_hash<>? AND revoked_at IS NULL AND expires_at>?')
          .run(at, id, req.portalSessionHash, at);
        if (changes) audit(id, null, 'account.other_sessions_revoked', 'user', id, { count: Number(changes) });
      });
      return res.json(readAccount(id, req.portalSessionHash));
    } catch (error) { return actionError(res, error); }
  });
  accountRouter.post('/password', (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof newPassword !== 'string' || newPassword.trim().length < 10 || newPassword.length > 128) {
      return res.status(400).json({ error: 'Choose a new password with 10 to 128 characters.' });
    }
    const { id } = req.portalUser;
    const saved = db.prepare('SELECT password_hash FROM portal_users WHERE id=?').get(id)?.password_hash;
    if (!passwordMatches(currentPassword, saved)) return res.status(400).json({ error: 'Your current password is incorrect.' });
    if (newPassword === currentPassword) return res.status(400).json({ error: 'Choose a different password.' });
    try {
      const replacement = withTransaction(() => {
        const { changes } = db.prepare('UPDATE portal_users SET password_hash=? WHERE id=? AND password_hash=?')
          .run(passwordHash(newPassword), id, saved);
        if (!changes) throw Object.assign(new Error('Your password changed in another session. Try again.'), { status: 409 });
        db.prepare('UPDATE portal_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL').run(now(), id);
        db.prepare("UPDATE portal_onboarding_challenges SET used_at=? WHERE purpose='recover' AND used_at IS NULL AND email=(SELECT email FROM portal_users WHERE id=?)")
          .run(now(), id);
        audit(id, null, 'account.password_changed', 'user', id);
        return storeSession(id);
      });
      const account = readAccount(id, hash(replacement));
      setSessionCookie(res, replacement);
      return res.json(account);
    } catch (error) { return actionError(res, error); }
  });
  router.use('/account', accountRouter);

  router.get('/workspace', authenticate, (req, res) => {
    const orgId = id(req.query.orgId);
    if (!orgId) return res.status(400).json({ error: 'Choose an organisation.' });
    if (!currentMembership(req, res, orgId)) return;
    return res.json(readWorkspace(req.portalUser.id, orgId));
  });
  router.get('/export/:orgId', authenticate, (req, res) => {
    const orgId = id(req.params.orgId);
    const auth = currentMembership(req, res, orgId, { roles: ['admin'] });
    if (!auth) return;
    const plan = servicePlan(servicePlanRow(orgId, true));
    const effortUsed = Number(db.prepare('SELECT COALESCE(SUM(e.minutes),0) AS value FROM portal_effort e JOIN portal_tickets t ON t.id=e.ticket_id WHERE t.org_id=? AND e.approved=1').get(orgId)?.value || 0);
    const visitsUsed = Number(db.prepare("SELECT COUNT(*) AS value FROM portal_effort e JOIN portal_tickets t ON t.id=e.ticket_id WHERE t.org_id=? AND e.approved=1 AND e.engineer LIKE 'site:%'").get(orgId)?.value || 0);
    const tickets = db.prepare(`SELECT t.*,u.name AS assignee_name FROM portal_tickets t LEFT JOIN portal_users u ON u.id=t.assignee_id
      WHERE t.org_id=? ORDER BY t.created_at DESC`).all(orgId);
    const rows = [
      ['Report', 'Organisation', 'Plan', 'Included hours', 'Used hours', 'Included visits', 'Used visits'],
      ['Service plan', auth.org.name, plan?.planName || '', plan?.includedHours || 0, Math.round(effortUsed / 60 * 100) / 100, plan?.includedVisits || 0, visitsUsed],
      [],
      ['Ticket', 'Title', 'Status', 'Priority', 'Classification', 'Channel', 'Source receipt', 'Received', 'First response', 'Response due', 'Coverage resumes', 'Next update', 'Closed', 'Assignee'],
      ...tickets.map(ticket => [ticket.public_id, ticket.title, ticket.status, ticket.priority, ticket.classification || '', ticket.channel, ticket.source_receipt_id || '', ticket.received_at || ticket.created_at, ticket.first_response_at || '', ticket.response_due_at || '', ticket.coverage_resumes_at || '', ticket.next_update_at || '', ticket.closed_at || '', ticket.assignee_name || ticket.assignee_label || '']),
    ];
    const csv = rows.map(row => row.map(csvCell).join(',')).join('\n');
    res.type('text/csv').set('Content-Disposition', `attachment; filename="${orgId}-service-report.csv"`).send(csv);
  });
  router.get('/reports/:orgId', authenticate, (req, res) => {
    const auth = currentMembership(req, res, id(req.params.orgId), { roles: ['admin'] });
    if (auth) sendMonthlyReport(req, res, auth.org);
  });
  router.get('/referrals/:code', (req, res) => {
    const organizationId = resolveReferral(req.params.code);
    res.json({ valid: Boolean(organizationId), referralCode: text(req.params.code, 100) });
  });
  router.post('/actions', authenticate, clientAction);

  function staffActor(req) {
    return req.staff?.email ? `staff:${req.staff.email}` : 'staff';
  }

  function staffAction(req, res, actor) {
    const body = req.body || {};
    const orgId = id(body.orgId);
    const action = normalizeAction(body.action);
    try {
      if (action === 'convert_enquiry') {
        requireFields(body, ['leadId', 'name']);
        let link;
        withTransaction(() => {
          const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(body.leadId);
          if (!lead) throw Object.assign(new Error('Enquiry not found.'), { status: 404 });
          const previous = db.prepare('SELECT org_id,project_id FROM lead_work WHERE lead_id=?').get(lead.id);
          if (previous?.project_id) { link = { orgId: previous.org_id, projectId: previous.project_id }; return; }
          if (lead.status !== 'qualified') throw Object.assign(new Error('Qualify the enquiry before creating a client project.'), { status: 409 });
          let client = orgId;
          if (client && !getOrg(client)) throw Object.assign(new Error('Organisation not found.'), { status: 404 });
          if (!client) {
            requireFields(body, ['organizationName']);
            client = randomUUID();
            db.prepare('INSERT INTO portal_organizations(id,name,referral_code,created_at) VALUES(?,?,?,?)')
              .run(client, text(body.organizationName,200), 'EVX-' + randomBytes(5).toString('hex').toUpperCase(), now());
            audit(actor,client,'organization.created','organization',client);
          }
          link = { orgId: client, projectId: insertProject({
            orgId: client, name: text(body.name, 200), summary: text(body.summary), ownerName: lead.owner,
          }) };
          db.prepare(`INSERT INTO lead_work(lead_id,org_id,project_id,version) VALUES(?,?,?,1) ON CONFLICT(lead_id)
            DO UPDATE SET org_id=excluded.org_id,project_id=excluded.project_id,version=lead_work.version+1`).run(lead.id,client,link.projectId);
          db.prepare("UPDATE leads SET status='closed' WHERE id=?").run(lead.id);
          db.prepare('INSERT INTO lead_history(lead_id,actor,detail,created_at) VALUES(?,?,?,?)')
            .run(lead.id,actor,'Created client project: ' + text(body.name,200),now());
          audit(actor,client,'project.created','project',link.projectId,{ enquiry: lead.id });
        });
        return res.json(link);
      }
      if (action !== 'create_organization' && !getOrg(orgId)) throw Object.assign(new Error('Organisation not found.'), { status: 404 });
      if (action === 'create_organization') {
        requireFields(body, ['name']);
        const org = { id: randomUUID(), referral: `EVX-${randomBytes(5).toString('hex').toUpperCase()}`, created: now() };
        db.prepare('INSERT INTO portal_organizations(id,name,referral_code,created_at) VALUES(?,?,?,?)').run(org.id, text(body.name, 200), org.referral, org.created);
        audit(actor, org.id, 'organization.created', 'organization', org.id);
        return res.status(201).json({ organization: { id: org.id, name: text(body.name, 200), referralCode: org.referral } });
      }
      if (action === 'set_staff_access') {
        requireFields(body, ['email', 'role']);
        const email = text(body.email, 200).toLowerCase();
        if (body.role !== 'remove' && !staffRoster().some(entry => entry.email === email && entry.role === 'editor')) {
          throw Object.assign(new Error('Choose an active staff editor from the identity roster.'), { status: 400 });
        }
        const project = body.role === 'delivery' && body.projectId ? projectForOrg(body.projectId, orgId) : null;
        if (body.role === 'delivery' && body.projectId && !project) throw Object.assign(new Error('Choose a project from this organisation.'), { status: 400 });
        staffAccess.set(orgId, email, body.role, project?.id);
        audit(actor, orgId, 'staff.grant_updated', 'organization', orgId, { email, role: body.role, projectId: project?.id });
        return res.json({ ok: true });
      }
      if (action === 'invite_user') {
        requireFields(body, ['email', 'name']);
        const org = getOrg(orgId);
        if (!org) throw Object.assign(new Error('Organisation not found.'), { status: 404 });
        const role = CLIENT_ROLES.has(text(body.role)) ? text(body.role) : 'member';
        const token = randomBytes(32).toString('base64url');
        const email = text(body.email, 200).toLowerCase();
        const name = text(body.name, 200);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Object.assign(new Error('Enter a valid recipient email.'), { status: 400 });
        if (db.prepare('SELECT 1 FROM portal_memberships m JOIN portal_users u ON u.id=m.user_id WHERE m.org_id=? AND m.active=1 AND u.email=?').get(org.id, email)) {
          throw Object.assign(new Error('This person already has access to the organisation.'), { status: 409 });
        }
        const expiresAt = new Date(Date.now() + INVITE_TTL_MS).toISOString();
        let queued = false;
        withTransaction(() => {
          db.prepare('INSERT INTO portal_invites(token_hash,org_id,email,name,role,expires_at,created_at) VALUES(?,?,?,?,?,?,?)').run(hash(token), org.id, email, name, role, expiresAt, now());
          audit(actor, org.id, 'membership.invited', 'invite', hash(token), { email, role });
          queued = Boolean(notifications?.enqueueInvitation?.({ organizationId: org.id, email, token }));
        });
        return res.status(201).json({ token, expiresAt, queued });
      }
      if (action === 'revoke_membership') {
        requireFields(body, ['userId']);
        const target = db.prepare('SELECT user_id FROM portal_memberships WHERE user_id=? AND org_id=?').get(body.userId, orgId);
        if (!target) throw Object.assign(new Error('Membership not found.'), { status: 404 });
        withTransaction(() => {
          db.prepare('UPDATE portal_memberships SET active=0 WHERE user_id=? AND org_id=?').run(body.userId, orgId);
          db.prepare('UPDATE portal_invites SET used_at=? WHERE org_id=? AND email=(SELECT email FROM portal_users WHERE id=?) AND used_at IS NULL')
            .run(now(), orgId, body.userId);
          if (!db.prepare('SELECT 1 FROM portal_memberships WHERE user_id=? AND active=1 LIMIT 1').get(body.userId)) {
            db.prepare('UPDATE portal_sessions SET revoked_at=? WHERE user_id=?').run(now(), body.userId);
          }
          audit(actor, orgId, 'membership.revoked', 'membership', String(body.userId));
        });
        return res.json({ userId: body.userId, active: false });
      }
      if (action === 'assign_project_member') {
        requireFields(body, ['projectId', 'userId']);
        const project = projectForOrg(body.projectId, orgId);
        const target = db.prepare('SELECT user_id FROM portal_memberships WHERE user_id=? AND org_id=? AND active=1').get(body.userId, orgId);
        if (!project || !target) throw Object.assign(new Error('Choose an active organisation member and project.'), { status: 404 });
        const access = text(body.access, 30);
        if (!['member', 'approver', 'none'].includes(access)) throw Object.assign(new Error('Choose member, approver or none.'), { status: 400 });
        if (access === 'none') {
          db.prepare('DELETE FROM portal_project_members WHERE project_id=? AND user_id=?').run(project.id, body.userId);
          db.prepare('DELETE FROM portal_project_approvers WHERE project_id=? AND user_id=?').run(project.id, body.userId);
        } else {
          db.prepare('INSERT OR IGNORE INTO portal_project_members(project_id,user_id) VALUES(?,?)').run(project.id, body.userId);
          if (access === 'approver') db.prepare('INSERT OR IGNORE INTO portal_project_approvers(project_id,user_id) VALUES(?,?)').run(project.id, body.userId);
          else db.prepare('DELETE FROM portal_project_approvers WHERE project_id=? AND user_id=?').run(project.id, body.userId);
        }
        audit(actor, orgId, 'project.member_assigned', 'project', project.id, { userId: body.userId, access });
        return res.json({ projectId: project.id, userId: body.userId, access });
      }
      if (action === 'create_project') {
        requireFields(body, ['name']);
        const projectId = insertProject({
          orgId, name: text(body.name, 200), summary: text(body.summary), ownerName: text(body.ownerName, 160) || actor, targetDate: body.targetDate,
        });
        audit(actor, orgId, 'project.created', 'project', projectId);
        return res.status(201).json({ project: { id: projectId } });
      }
      if (action === 'create_milestone') {
        requireFields(body, ['projectId', 'title']);
        const project = projectForOrg(body.projectId, orgId);
        if (!project) throw Object.assign(new Error('Project not found.'), { status: 404 });
        const milestoneId = randomUUID();
        const position = Number.isFinite(Number(body.position)) ? Number(body.position) : Number(db.prepare('SELECT COALESCE(MAX(position),-1)+1 AS value FROM portal_milestones WHERE project_id=?').get(project.id).value);
        db.prepare('INSERT INTO portal_milestones(id,project_id,title,status,due_date,position,updated_at) VALUES(?,?,?,?,?,?,?)').run(milestoneId, project.id, text(body.title, 200), MILESTONE_STATUSES.has(text(body.status)) ? text(body.status) : 'Planned', safeDate(body.dueDate) || null, position, now());
        audit(actor, orgId, 'milestone.created', 'milestone', milestoneId);
        return res.status(201).json({ milestone: { id: milestoneId } });
      }
      if (['publish_update', 'add_project_update'].includes(action)) {
        requireFields(body, ['projectId', 'body']);
        const project = projectForOrg(body.projectId, orgId);
        if (!project) throw Object.assign(new Error('Project not found.'), { status: 404 });
        const updateId = randomUUID();
        const createdAt = now();
        withTransaction(() => {
          db.prepare('INSERT INTO portal_project_updates(id,project_id,body,author_name,created_at) VALUES(?,?,?,?,?)').run(updateId, project.id, text(body.body), actor.replace(/^staff:/, ''), createdAt);
          db.prepare('UPDATE portal_projects SET updated_at=? WHERE id=?').run(now(), project.id);
          audit(actor, orgId, 'project.updated', 'project', project.id, { updateId });
          enqueueProjectUpdate(orgId, project.id, updateId);
        });
        return res.status(201).json({ update: { id: updateId } });
      }
      if (action === 'set_project_delivery') {
        const project = projectForOrg(body.projectId, orgId);
        if (!project) throw Object.assign(new Error('Project not found.'), { status: 404 });
        const status = text(body.status);
        if (!PROJECT_STATUSES.has(status)) throw Object.assign(new Error('Choose a project status.'), { status: 400 });
        if (status === 'Paused') requireFields(body, ['reason', 'nextAction']);
        if (['Launched', 'Completed'].includes(status)) requireFields(body, ['handover', 'warranty']);
        const nextUpdate = body.nextUpdate ? safeDate(body.nextUpdate) : '';
        const link = safeUrl(body.handoverUrl);
        const invalidDate = body.nextUpdate && (!/^\d{4}-\d{2}-\d{2}$/.test(body.nextUpdate) || !nextUpdate.startsWith(body.nextUpdate));
        const invalidLink = body.handoverUrl && (!link || new URL(link).username || new URL(link).password);
        if (invalidDate || invalidLink) throw Object.assign(new Error('Check the next update date and handover link.'), { status: 400 });
        withTransaction(() => {
          const previous = db.prepare('SELECT revision FROM portal_project_delivery WHERE project_id=?').get(project.id);
          if (Number(body.revision ?? 0) !== (previous?.revision || 0)) {
            throw Object.assign(new Error('Project delivery changed. Reload it before saving.'), { status: 409 });
          }
          db.prepare(`INSERT INTO portal_project_delivery(project_id,reason,next_action,next_update,handover,handover_url,warranty)
            VALUES(?,?,?,?,?,?,?) ON CONFLICT(project_id) DO UPDATE SET reason=excluded.reason,next_action=excluded.next_action,
            next_update=excluded.next_update,handover=excluded.handover,handover_url=excluded.handover_url,
            warranty=excluded.warranty,revision=portal_project_delivery.revision+1`)
            .run(project.id, text(body.reason), text(body.nextAction), nextUpdate, text(body.handover), link, text(body.warranty));
          db.prepare('UPDATE portal_projects SET status=?,updated_at=? WHERE id=?').run(status, now(), project.id);
          audit(actor, orgId, 'project.delivery_updated', 'project', project.id, { status });
          enqueueProjectUpdate(orgId, project.id, project.id + ':delivery:' + ((previous?.revision || 0) + 1));
        });
        return res.json({ project: { id: project.id, status } });
      }
      if (action === 'submit_deliverable') {
        requireFields(body, ['milestoneId', 'version', 'summary']);
        const milestone = db.prepare('SELECT m.*,p.org_id,p.id AS project_id FROM portal_milestones m JOIN portal_projects p ON p.id=m.project_id WHERE m.id=? AND p.org_id=?').get(body.milestoneId, orgId);
        if (!milestone) throw Object.assign(new Error('Milestone not found.'), { status: 404 });
        if (db.prepare('SELECT id FROM portal_deliverables WHERE milestone_id=? AND version=?').get(milestone.id, text(body.version, 80))) throw Object.assign(new Error('That deliverable version already exists.'), { status: 409 });
        const deliverableId = randomUUID();
        withTransaction(() => {
          db.prepare('INSERT INTO portal_deliverables(id,milestone_id,version,summary,url,attachment_key,status,submitted_by,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(
            deliverableId, milestone.id, text(body.version, 80), text(body.summary), safeUrl(body.url), text(body.attachmentKey, 200), 'Awaiting client review', actor, now(),
          );
          db.prepare('UPDATE portal_milestones SET status=?,status_reason=?,updated_at=? WHERE id=?').run('Awaiting client review', '', now(), milestone.id);
          audit(actor, orgId, 'deliverable.submitted', 'deliverable', deliverableId, { milestoneId: milestone.id, version: text(body.version, 80) });
          const approvers = db.prepare(`
            SELECT DISTINCT m.user_id FROM portal_memberships m
            WHERE m.org_id=? AND m.active=1 AND (m.role IN ('admin','approver') OR m.user_id IN (SELECT user_id FROM portal_project_approvers WHERE project_id=?))
          `).all(orgId, milestone.project_id);
          for (const approver of approvers) enqueueNotification({ organizationId: orgId, userId: approver.user_id, kind: 'deliverable_review', key: deliverableId, path: '/portal/projects/' + milestone.project_id });
        });
        return res.status(201).json({ deliverable: { id: deliverableId, status: 'Awaiting client review', version: text(body.version, 80) } });
      }
      if (['set_milestone_status', 'update_milestone'].includes(action)) {
        requireFields(body, ['milestoneId']);
        const milestone = db.prepare('SELECT m.*,p.org_id FROM portal_milestones m JOIN portal_projects p ON p.id=m.project_id WHERE m.id=? AND p.org_id=?').get(body.milestoneId, orgId);
        if (!milestone) throw Object.assign(new Error('Milestone not found.'), { status: 404 });
        const status = MILESTONE_STATUSES.has(text(body.status)) ? text(body.status) : milestone.status;
        const dueDate = safeDate(body.dueDate) || milestone.due_date;
        const reason = text(body.reason, 500);
        if ((status === 'Blocked' || dueDate !== milestone.due_date) && !reason) throw Object.assign(new Error('Add a reason for a blocker or date change.'), { status: 400 });
        db.prepare('UPDATE portal_milestones SET status=?,due_date=?,status_reason=?,updated_at=? WHERE id=?').run(status, dueDate, reason, now(), milestone.id);
        audit(actor, orgId, 'milestone.updated', 'milestone', milestone.id, { status });
        return res.json({ milestone: { id: milestone.id, status, statusReason: reason } });
      }
      if (['create_ticket', 'staff_create_ticket', 'create_bug'].includes(action)) {
        requireFields(body, ['title', 'description', 'impact']);
        const project = body.projectId ? projectForOrg(body.projectId, orgId) : null;
        if (body.projectId && !project) throw Object.assign(new Error('Project not found.'), { status: 404 });
        const requester = body.requesterId && db.prepare('SELECT u.id FROM portal_users u JOIN portal_memberships m ON m.user_id=u.id WHERE u.id=? AND m.org_id=? AND m.active=1').get(body.requesterId, orgId);
        const requesterId = requester?.id;
        if (!requesterId) throw Object.assign(new Error('Choose a client requester.'), { status: 400 });
        const intakeKey = actorIdempotencyKey(actor, body.idempotencyKey || body.requestId || body.sourceReceiptId);
        if (intakeKey) {
          const duplicate = db.prepare('SELECT public_id,requester_id,status FROM portal_tickets WHERE org_id=? AND idempotency_key=?').get(orgId, intakeKey);
          if (duplicate) return res.status(200).json({ ticket: { id: duplicate.public_id, requesterId: duplicate.requester_id, status: duplicate.status }, duplicate: true });
        }
        const ticketId = randomUUID();
        const publicId = 'EVX-' + randomBytes(4).toString('hex').toUpperCase();
        const receivedAt = safeDate(body.receivedAt) || now();
        const priority = normalizePriority(body.priority);
        const plan = servicePlan(servicePlanRow(orgId));
        const timing = ticketTiming(plan, receivedAt, priority);
        const initialOwner = priority === 'critical' ? planContact(plan) : '';
        const kind = action === 'create_bug' ? 'bug' : (project ? 'bug' : 'support');
        const classification = TICKET_CLASSIFICATIONS.has(text(body.classification, 40)) ? text(body.classification, 40) : (kind === 'bug' ? 'delivery_defect' : 'managed_support');
        const sourceReceiptId = text(body.sourceReceiptId, 160);
        withTransaction(() => {
          db.prepare('INSERT INTO portal_tickets(id,public_id,org_id,project_id,kind,title,description,impact,priority,status,channel,requester_id,created_at,received_at,response_due_at,coverage_resumes_at,next_update_at,assignee_label,source_receipt_id,classification,idempotency_key) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
            ticketId, publicId, orgId, project?.id || null, kind, text(body.title, 200), text(body.description), text(body.impact, 1000), priority, 'Received', text(body.channel, 40) || 'phone', requesterId, now(), receivedAt, timing.dueAt, timing.resumesAt, safeDate(body.nextUpdateAt) || null, initialOwner, sourceReceiptId || null, classification, intakeKey || null,
          );
          db.prepare('INSERT INTO portal_ticket_participants(ticket_id,user_id) VALUES(?,?)').run(ticketId, requesterId);
          saveTicketDetails(ticketId, body);
          audit(actor, orgId, 'ticket.created_by_staff', 'ticket', ticketId, { publicId, channel: text(body.channel, 40) || 'phone', receivedAt });
          enqueueNotification({ organizationId: orgId, userId: requesterId, kind: 'ticket_received', key: ticketId, path: '/portal/tickets/' + publicId });
        });
        return res.status(201).json({ ticket: { id: publicId, internalId: ticketId, status: 'Received', requesterId, priority, classification, sourceReceiptId: sourceReceiptId || null, responseDueAt: timing.dueAt, coverageResumesAt: timing.resumesAt, assignee: initialOwner || null } });
      }
      if (action === 'merge_ticket') {
        const canonicalId = body.canonicalTicketId || body.primaryTicketId || body.ticketId;
        const sourceId = body.sourceTicketId || body.duplicateTicketId || body.mergedTicketId;
        requireFields({ ticketId: canonicalId, sourceTicketId: sourceId }, ['ticketId', 'sourceTicketId']);
        const canonical = ticketForOrg(canonicalId, orgId);
        const source = ticketForOrg(sourceId, orgId);
        if (!canonical || !source) throw Object.assign(new Error('Both tickets must belong to this organisation.'), { status: 404 });
        if (canonical.id === source.id) throw Object.assign(new Error('Choose two different tickets to merge.'), { status: 400 });
        if (canonical.requester_id !== source.requester_id) throw Object.assign(new Error('Only tickets from the same verified requester can be merged.'), { status: 409 });
        if (canonical.merged_into_id || source.merged_into_id) throw Object.assign(new Error('A ticket in this merge has already been merged.'), { status: 409 });
        withTransaction(() => {
          const canonicalReceived = canonical.received_at || canonical.created_at;
          db.prepare('INSERT OR IGNORE INTO portal_ticket_merges(canonical_ticket_id,source_ticket_id,source_public_id,source_channel,source_received_at,source_receipt_id,actor_id,created_at) VALUES(?,?,?,?,?,?,?,?)').run(canonical.id, canonical.id, canonical.public_id, canonical.channel, canonicalReceived, canonical.source_receipt_id || null, actor, now());
          db.prepare('INSERT INTO portal_ticket_merges(canonical_ticket_id,source_ticket_id,source_public_id,source_channel,source_received_at,source_receipt_id,actor_id,created_at) VALUES(?,?,?,?,?,?,?,?)').run(canonical.id, source.id, source.public_id, source.channel, source.received_at || source.created_at, source.source_receipt_id || null, actor, now());
          db.prepare('UPDATE portal_tickets SET merged_into_id=?,status=\'Closed\',closed_at=?,resolution_summary=? WHERE id=?').run(canonical.id, now(), `Merged into ${canonical.public_id}`, source.id);
          audit(actor, orgId, 'ticket.merged', 'ticket', canonical.id, { sourceTicketId: source.id, sourcePublicId: source.public_id });
          enqueueNotification({ organizationId: orgId, userId: canonical.requester_id, kind: 'ticket_reply', key: `merge:${canonical.id}:${source.id}`, path: '/portal/tickets/' + canonical.public_id });
        });
        return res.json({ ticket: { id: canonical.public_id, status: canonical.status, mergedTicketId: source.public_id } });
      }
      if (['add_ticket_participant', 'remove_ticket_participant'].includes(action)) {
        requireFields(body, ['ticketId', 'userId']);
        const ticket = ticketForOrg(body.ticketId, orgId);
        if (!ticket) throw Object.assign(new Error('Ticket not found.'), { status: 404 });
        if (!membership(body.userId, orgId)) throw Object.assign(new Error('Choose an active client contact.'), { status: 400 });
        if (ticket.requester_id === body.userId) throw Object.assign(new Error('The original requester already has access.'), { status: 409 });
        const add = action === 'add_ticket_participant';
        withTransaction(() => {
          if (add) db.prepare('INSERT OR IGNORE INTO portal_ticket_participants(ticket_id,user_id) VALUES(?,?)').run(ticket.id, body.userId);
          else db.prepare('DELETE FROM portal_ticket_participants WHERE ticket_id=? AND user_id=?').run(ticket.id, body.userId);
          audit(actor, orgId, add ? 'ticket.participant_added' : 'ticket.participant_removed', 'ticket', ticket.id, { userId: body.userId });
        });
        return res.json({ ok: true });
      }
      if (['set_ticket_status', 'assign_ticket', 'resolve_ticket', 'reply_ticket', 'add_ticket_note'].includes(action)) {
        requireFields(body, ['ticketId']);
        if (action === 'reply_ticket' || action === 'add_ticket_note') requireFields(body, ['message']);
        const ticket = ticketForOrg(body.ticketId, orgId);
        if (!ticket) throw Object.assign(new Error('Ticket not found.'), { status: 404 });
        const replyToken = body.idempotencyKey || body.requestId;
        const replyKey = action === 'reply_ticket' && replyToken ? actorIdempotencyKey(actor, `${ticket.id}:${replyToken}`) : '';
        if (replyKey) {
          const duplicateMessage = db.prepare('SELECT id FROM portal_messages WHERE ticket_id=? AND author_id=? AND idempotency_key=?').get(ticket.id, actor, replyKey);
          if (duplicateMessage) return res.status(200).json({ ticket: { id: ticket.public_id, status: ticket.status }, message: { id: duplicateMessage.id }, duplicate: true });
        }
        const nextStatus = action === 'resolve_ticket' ? 'Ready to verify' : TICKET_STATUSES.has(text(body.status)) ? text(body.status) : (action === 'reply_ticket' && ticket.status === 'Received' ? 'In progress' : ticket.status);
        let assigned = action === 'assign_ticket' ? text(body.assigneeId, 120) || null : ticket.assignee_id;
        let assigneeLabel = ticket.assignee_label || '';
        if (action === 'assign_ticket' && text(body.assigneeName)) {
          const assignee = db.prepare('SELECT id FROM portal_users WHERE lower(name)=lower(?) OR lower(email)=lower(?) LIMIT 1').get(text(body.assigneeName, 200), text(body.assigneeName, 200));
          assigned = assignee?.id || null;
          assigneeLabel = text(body.assigneeName, 200);
        }
        if (action === 'assign_ticket' && assigned && !db.prepare('SELECT 1 FROM portal_memberships WHERE user_id=? AND org_id=? AND active=1').get(assigned, orgId)) {
          throw Object.assign(new Error('Choose an active member of this organisation as the owner.'), { status: 400 });
        }
        const priority = normalizePriority(body.priority || ticket.priority);
        const classification = TICKET_CLASSIFICATIONS.has(text(body.classification, 40)) ? text(body.classification, 40) : (ticket.classification || 'managed_support');
        const plan = servicePlan(servicePlanRow(orgId));
        const timing = ticketTiming(plan, ticket.received_at || ticket.created_at, priority);
        if (priority === 'critical' && !assigneeLabel) assigneeLabel = planContact(plan);
        let messageId = null;
        let meaningfulResponse = false;
        withTransaction(() => {
          meaningfulResponse = action === 'reply_ticket' && text(body.message).length >= 2;
          db.prepare('UPDATE portal_tickets SET status=?,assignee_id=?,assignee_label=?,priority=?,classification=?,response_due_at=?,coverage_resumes_at=?,next_update_at=?,first_response_at=?,closed_at=? WHERE id=?').run(
            nextStatus, assigned, assigneeLabel, priority, classification, timing.dueAt, timing.resumesAt, safeDate(body.nextUpdateAt) || ticket.next_update_at || null,
            meaningfulResponse ? (ticket.first_response_at || now()) : ticket.first_response_at,
            nextStatus === 'Closed' ? (ticket.closed_at || now()) : null, ticket.id,
          );
          messageId = (action === 'reply_ticket' || action === 'add_ticket_note') ? insertMessage(ticket.id, actor, body.message, action === 'add_ticket_note' ? 'internal' : 'public', replyKey || null) : null;
          if (action === 'resolve_ticket') db.prepare('UPDATE portal_tickets SET resolution_summary=?,release_note=? WHERE id=?').run(text(body.resolutionSummary), text(body.releaseNote), ticket.id);
          if (action === 'reply_ticket' && meaningfulResponse || action === 'resolve_ticket') {
            const participants = db.prepare('SELECT user_id FROM portal_ticket_participants WHERE ticket_id=?').all(ticket.id).map(person => person.user_id);
            const event = messageId || hash(JSON.stringify([ticket.id, text(body.resolutionSummary), text(body.releaseNote)]));
            for (const userId of new Set([ticket.requester_id, ...participants])) {
              enqueueNotification({ organizationId: orgId, userId, kind: 'ticket_reply', key: event, path: '/portal/tickets/' + ticket.public_id });
            }
          }
          audit(actor, orgId, `ticket.${action}`, 'ticket', ticket.id, { status: nextStatus });
        });
        return res.json({ ticket: { id: ticket.public_id, status: nextStatus, priority, classification, responseDueAt: timing.dueAt, coverageResumesAt: timing.resumesAt, assignee: assigneeLabel || null } });
      }
      if (action === 'record_effort') {
        requireFields(body, ['ticketId']);
        const ticket = ticketForOrg(body.ticketId, orgId);
        const minutes = Number(body.minutes);
        if (!ticket || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) throw Object.assign(new Error('Enter valid ticket effort.'), { status: 400 });
        if (body.approved === true && ticket.classification === 'change_request') {
          const approvedScope = db.prepare("SELECT 1 FROM portal_features WHERE related_ticket_id=? AND status IN ('Planned','Delivered') AND approver_id IS NOT NULL AND change_order_ref<>''").get(ticket.id);
          if (!approvedScope) throw Object.assign(new Error('Record client approval and the signed change order before charging separate work.'), { status: 409 });
        }
        const effortId = randomUUID();
        db.prepare('INSERT INTO portal_effort(id,ticket_id,engineer,minutes,approved,created_at) VALUES(?,?,?,?,?,?)').run(effortId, ticket.id, text(body.engineer, 200) || actor, minutes, body.approved === true ? 1 : 0, now());
        audit(actor, orgId, 'effort.recorded', 'effort', effortId, { ticketId: ticket.id, minutes });
        return res.status(201).json({ effort: { id: effortId, minutes } });
      }
      if (action === 'reply_feature') return postFeatureReply(body, orgId, actor, null, res);
      if (['set_feature_scope', 'set_feature_decision', 'decide_feature'].includes(action)) {
        requireFields(body, ['featureId']);
        const feature = db.prepare('SELECT * FROM portal_features WHERE id=? AND org_id=?').get(body.featureId, orgId);
        if (!feature) throw Object.assign(new Error('Feature request not found.'), { status: 404 });
        const status = FEATURE_STATUSES.has(text(body.status)) ? text(body.status) : feature.status;
        const milestone = body.milestoneId ? db.prepare('SELECT m.id FROM portal_milestones m JOIN portal_projects p ON p.id=m.project_id WHERE m.id=? AND m.project_id=? AND p.org_id=?').get(body.milestoneId, feature.project_id, orgId) : null;
        if (body.milestoneId && !milestone) throw Object.assign(new Error('Choose a milestone from this project.'), { status: 400 });
        const relatedTicket = body.relatedTicketId ? ticketForOrg(body.relatedTicketId, orgId) : null;
        if (body.relatedTicketId && (!relatedTicket || relatedTicket.project_id !== feature.project_id)) throw Object.assign(new Error('Choose a related ticket from this project.'), { status: 400 });
        const proposedCost = Object.hasOwn(body, 'proposedCost') ? text(body.proposedCost, 200) : feature.proposed_cost;
        const proposedSchedule = Object.hasOwn(body, 'proposedSchedule') ? text(body.proposedSchedule, 500) : feature.proposed_schedule;
        const decisionReason = Object.hasOwn(body, 'decisionReason') ? text(body.decisionReason) : feature.decision_reason;
        const relatedTicketId = body.relatedTicketId ? relatedTicket.id : (feature.related_ticket_id || null);
        const changeOrderRef = Object.hasOwn(body, 'changeOrderRef') ? text(body.changeOrderRef, 200) : (feature.change_order_ref || '');
        if (['Deferred', 'Declined'].includes(status) && !decisionReason) throw Object.assign(new Error('Add a reason before deferring or declining this request.'), { status: 400 });
        const latestDecision = db.prepare('SELECT decision FROM portal_feature_decisions WHERE feature_id=? ORDER BY created_at DESC,rowid DESC LIMIT 1').get(feature.id);
        const clientApproved = latestDecision?.decision === 'approved';
        const changedTerms = proposedCost !== feature.proposed_cost || proposedSchedule !== feature.proposed_schedule;
        if (['Planned', 'Delivered'].includes(status) && changedTerms && (proposedCost || proposedSchedule || feature.proposed_cost || feature.proposed_schedule)) {
          throw Object.assign(new Error('Send the revised cost or schedule for client approval before planning the work.'), { status: 409 });
        }
        if (['Planned', 'Delivered'].includes(status) && (proposedCost || proposedSchedule || feature.proposed_cost || feature.proposed_schedule) && !['Planned', 'Delivered'].includes(feature.status) && !clientApproved) throw Object.assign(new Error('The client must accept the proposed scope before this feature can be scheduled or delivered.'), { status: 409 });
        if (body.expectedRevision != null && Number(body.expectedRevision) !== featureScopeRevision(feature)) throw Object.assign(new Error('This feature changed while you were editing it. Reload the latest request.'), { status: 409 });
        const decisionId = randomUUID();
        const nextRevision = featureScopeRevision(feature) + 1;
        withTransaction(() => {
          db.prepare('UPDATE portal_features SET status=?,decision_reason=?,proposed_cost=?,proposed_schedule=?,milestone_id=?,related_ticket_id=?,change_order_ref=?,scope_revision=?,updated_at=? WHERE id=?').run(status, decisionReason, proposedCost, proposedSchedule, milestone?.id || feature.milestone_id || null, relatedTicketId, changeOrderRef, nextRevision, now(), feature.id);
          db.prepare('INSERT INTO portal_feature_decisions(id,feature_id,decision,comment,actor_id,created_at) VALUES(?,?,?,?,?,?)').run(decisionId, feature.id, status, decisionReason, actor, now());
          db.prepare('INSERT INTO portal_feature_scopes(id,feature_id,status,proposed_cost,proposed_schedule,milestone_id,created_at,actor_id) VALUES(?,?,?,?,?,?,?,?)').run(randomUUID(), feature.id, status, proposedCost, proposedSchedule, milestone?.id || feature.milestone_id || null, now(), actor);
          audit(actor, orgId, 'feature.decided', 'feature', feature.id, { status });
          enqueueNotification({ organizationId: orgId, userId: feature.requester_id, kind: 'feature_decision', key: decisionId, path: '/portal/features/' + feature.id });
        });
        return res.json({ feature: { id: feature.id, status, milestoneId: milestone?.id || feature.milestone_id || null, relatedTicketId, changeOrderRef, scopeRevision: nextRevision } });
      }
      if (action === 'set_service_plan') {
        const planId = db.prepare('SELECT id FROM portal_service_plans WHERE org_id=?').get(orgId)?.id || randomUUID();
        const calendarInput = body.calendar && typeof body.calendar === 'object' ? body.calendar : {
          timezone: text(body.timezone, 80) || 'Africa/Lagos', opensAt: text(body.opensAt, 10) || '09:00', closesAt: text(body.closesAt, 10) || '18:00',
          workingDays: body.workingDays, holidays: body.holidays, responseMinutes: body.responseMinutes,
        };
        const calendar = normalizeServiceCalendar(calendarInput);
        const oldPlan = servicePlanRow(orgId, true);
        const active = staffAccess?.role(req.staff, orgId) === 'service' ? oldPlan?.active || 0 : body.active === false ? 0 : 1;
        const coverageStart = safeDate(body.coverageStart) || null;
        const coverageEnd = safeDate(body.coverageEnd) || null;
        if (coverageStart && coverageEnd && Date.parse(coverageEnd) < Date.parse(coverageStart)) throw Object.assign(new Error('Service end must be after service start.'), { status: 400 });
        db.prepare(`INSERT INTO portal_service_plans(id,org_id,plan_name,coverage_start,coverage_end,included_hours,included_visits,timezone,coverage_text,primary_owner,backup_contact,calendar_json,active) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
          ON CONFLICT(org_id) DO UPDATE SET plan_name=excluded.plan_name,coverage_start=excluded.coverage_start,coverage_end=excluded.coverage_end,included_hours=excluded.included_hours,included_visits=excluded.included_visits,timezone=excluded.timezone,coverage_text=excluded.coverage_text,primary_owner=excluded.primary_owner,backup_contact=excluded.backup_contact,calendar_json=excluded.calendar_json,active=excluded.active`).run(
          planId, orgId, text(body.planName, 120) || 'Managed IT', coverageStart, coverageEnd, Math.max(0, Number(body.includedHours) || 0), Math.max(0, Number(body.includedVisits) || 0), calendar.timezone, text(body.coverageText, 500), text(body.primaryOwner, 200), text(body.backupContact, 200), JSON.stringify(calendar), active,
        );
        db.prepare('UPDATE portal_service_plans SET phone=?,email=?,systems=? WHERE id=?').run(text(body.phone, 120), text(body.email, 200), JSON.stringify(Array.isArray(body.systems) ? body.systems.map(value => text(value, 160)).filter(Boolean).slice(0, 100) : []), planId);
        audit(actor, orgId, 'service_plan.updated', 'service_plan', planId);
        return res.json({ servicePlan: { id: planId, active: Boolean(active), calendar, primaryOwner: text(body.primaryOwner, 200), backupContact: text(body.backupContact, 200) } });
      }
      if (action === 'verify_service_payment') {
        requireFields(body, ['paymentReference']);
        const existing = servicePlanRow(orgId, true);
        if (!existing) throw Object.assign(new Error('Configure the service plan before verifying payment.'), { status: 409 });
        withTransaction(() => {
          db.prepare('UPDATE portal_service_plans SET active=? WHERE id=?').run(body.cleared === true ? 1 : 0, existing.id);
          audit(actor, orgId, 'service_plan.payment_reviewed', 'service_plan', existing.id, {
            reference: text(body.paymentReference, 160), cleared: body.cleared === true,
          });
        });
        return res.json({ servicePlan: { id: existing.id, active: body.cleared === true } });
      }
      throw Object.assign(new Error('Unknown staff portal action.'), { status: 400 });
    } catch (error) {
      return actionError(res, error);
    }
  }

  const portalStaffRole = (req, orgId) => staffAccess?.role(req.staff, orgId) || (req.staff?.role === 'admin' ? 'admin' : undefined);
  const staffOrganizations = req => {
    const all = db.prepare('SELECT id,name,referral_code AS referralCode FROM portal_organizations ORDER BY name').all();
    return staffAccess?.organizations(req.staff, all) ?? all;
  };
  const staffDenied = res => res.status(403).json({ error: 'This staff account does not have access to that client operation.' });

  staffRouter.get('/workspace', (req, res) => {
    const orgId = id(req.query.orgId);
    const organizations = staffOrganizations(req);
    if (!orgId) return res.json({ organizations, staffRole: req.staff?.role });
    const role = portalStaffRole(req, orgId);
    if (!role) return staffDenied(res);
    if (!getOrg(orgId)) return res.status(404).json({ error: 'Organisation not found.' });
    const workspace = readWorkspace('', orgId, true);
    if (role === 'admin') return res.json({ organizations, staffRole: role, ...workspace, staffGrants: staffAccess?.list(orgId) || [] });
    if (role === 'finance') return res.json({ organizations, staffRole: role, organization: workspace.organization, servicePlan: workspace.servicePlan });
    if (role === 'delivery') {
      const assigned = staffAccess.project(req.staff, orgId);
      const inScope = projectId => !assigned || projectId === assigned;
      const publishedIssue = ticket => ({ id: ticket.id, kind: ticket.kind, projectId: ticket.projectId, title: ticket.title, status: ticket.status, resolutionSummary: ticket.resolutionSummary });
      const projects = workspace.projects.filter(project => inScope(project.id)).map(project => ({ ...project, issues: project.issues.filter(ticket => ticket.kind === 'bug').map(publishedIssue) }));
      const tickets = workspace.tickets.filter(ticket => ticket.kind === 'bug' && ticket.projectId && inScope(ticket.projectId)).map(publishedIssue);
      const features = workspace.features.filter(feature => inScope(feature.projectId));
      return res.json({ organizations, staffRole: role, organization: workspace.organization, projects, tickets, features });
    }
    const projects = workspace.projects.map(({ id, name }) => ({ id, name }));
    return res.json({ organizations, staffRole: role, organization: workspace.organization, projects, tickets: workspace.tickets, members: workspace.members,
      servicePlan: role === 'service' ? workspace.servicePlan : undefined, notificationDelivery: role === 'service' ? workspace.notificationDelivery : undefined });
  });
  staffRouter.get('/organizations', (req, res) => res.json({ organizations: staffOrganizations(req) }));
  function sendMonthlyReport(req, res, org) {
    try {
      const plan = servicePlan(servicePlanRow(org.id, true));
      const { summary, csv } = portalServiceReport(db, org, plan, req.query.month);
      return res.type('text/csv').set('Content-Disposition', `attachment; filename="evolve-service-report-${summary.month}.csv"`).send(csv);
    } catch (error) {
      return actionError(res, error);
    }
  }

  staffRouter.get('/reports/:orgId', (req, res) => {
    const orgId = id(req.params.orgId);
    if (!['admin', 'finance', 'service'].includes(portalStaffRole(req, orgId))) return staffDenied(res);
    const org = getOrg(orgId);
    return org ? sendMonthlyReport(req, res, org) : res.status(404).json({ error: 'Organisation not found.' });
  });
  staffRouter.get('/export/:orgId', (req, res) => {
    const orgId = id(req.params.orgId);
    if (!['admin', 'service'].includes(portalStaffRole(req, orgId))) return staffDenied(res);
    if (!getOrg(orgId)) return res.status(404).send('Organisation not found.');
    const plan = servicePlan(servicePlanRow(orgId, true));
    const effortUsed = Number(db.prepare('SELECT COALESCE(SUM(e.minutes),0) AS value FROM portal_effort e JOIN portal_tickets t ON t.id=e.ticket_id WHERE t.org_id=? AND e.approved=1').get(orgId)?.value || 0);
    const visitsUsed = Number(db.prepare("SELECT COUNT(*) AS value FROM portal_effort e JOIN portal_tickets t ON t.id=e.ticket_id WHERE t.org_id=? AND e.approved=1 AND e.engineer LIKE 'site:%'").get(orgId)?.value || 0);
    const tickets = db.prepare('SELECT public_id,title,status,priority,classification,channel,source_receipt_id,received_at,created_at,first_response_at,response_due_at,coverage_resumes_at,next_update_at,closed_at,assignee_label FROM portal_tickets WHERE org_id=? ORDER BY created_at DESC').all(orgId);
    const rows = [
      ['Report', 'Organisation', 'Plan', 'Included hours', 'Used hours', 'Included visits', 'Used visits'],
      ['Service plan', getOrg(orgId).name, plan?.planName || '', plan?.includedHours || 0, Math.round(effortUsed / 60 * 100) / 100, plan?.includedVisits || 0, visitsUsed],
      [],
      ['Ticket', 'Title', 'Status', 'Priority', 'Classification', 'Channel', 'Source receipt', 'Received', 'Created', 'First response', 'Response due', 'Coverage resumes', 'Next update', 'Closed', 'Assignee'],
      ...tickets.map(ticket => [ticket.public_id, ticket.title, ticket.status, ticket.priority, ticket.classification || '', ticket.channel, ticket.source_receipt_id || '', ticket.received_at || '', ticket.created_at, ticket.first_response_at || '', ticket.response_due_at || '', ticket.coverage_resumes_at || '', ticket.next_update_at || '', ticket.closed_at || '', ticket.assignee_label || '']),
    ];
    const csv = rows.map(row => row.map(csvCell).join(',')).join('\n');
    res.type('text/csv').set('Content-Disposition', `attachment; filename="${orgId}-tickets.csv"`).send(csv);
  });
  staffRouter.post('/actions', (req, res) => {
    const action = normalizeAction(req.body?.action);
    const orgId = id(req.body?.orgId);
    if (!staffAccess?.canAct(req.staff, orgId, action) && req.staff?.role !== 'admin') return staffDenied(res);
    if (portalStaffRole(req, orgId) === 'delivery') {
      const scope = staffAccess.project(req.staff, orgId);
      const body = req.body || {};
      const usesFeature = ['set_feature_scope', 'set_feature_decision', 'decide_feature', 'reply_feature'].includes(action);
      const usesMilestone = ['submit_deliverable', 'set_milestone_status', 'update_milestone'].includes(action);
      const projectId = usesFeature
        ? db.prepare('SELECT project_id FROM portal_features WHERE id=? AND org_id=?').get(id(body.featureId), orgId)?.project_id
        : usesMilestone
          ? db.prepare('SELECT m.project_id FROM portal_milestones m JOIN portal_projects p ON p.id=m.project_id WHERE m.id=? AND p.org_id=?').get(id(body.milestoneId), orgId)?.project_id
          : id(body.projectId);
      if (scope && scope !== projectId) return staffDenied(res);
    }
    return staffAction(req, res, staffActor(req));
  });

  function resolveReferral(code) {
    const candidate = text(code, 100).toUpperCase();
    return db.prepare('SELECT id FROM portal_organizations WHERE referral_code=?').get(candidate)?.id || null;
  }

  function authorizeAttachment(req, options, mode = 'read') {
    const organizationId = id(options?.orgId);
    const entity = options?.entity;
    const parentId = text(options?.parentId, 120);
    if (!getOrg(organizationId)) return null;
    if (req.staff?.email || req.staff?.role) {
      const role = portalStaffRole(req, organizationId);
      if (entity === 'ticket' && ['admin', 'service', 'support'].includes(role)) return db.prepare('SELECT id FROM portal_tickets WHERE org_id=? AND (id=? OR public_id=?)').get(organizationId, parentId, parentId)?.id || null;
      if (entity === 'feature' && ['admin', 'delivery'].includes(role)) {
        const feature = db.prepare('SELECT id,project_id FROM portal_features WHERE org_id=? AND id=?').get(organizationId, parentId);
        const assigned = role === 'delivery' ? staffAccess.project(req.staff, organizationId) : null;
        return feature && (!assigned || feature.project_id === assigned) ? feature.id : null;
      }
      return null;
    }
    const user = req.portalUser;
    const member = user && membership(user.id, organizationId);
    if (!member) return null;
    if (entity === 'ticket') {
      const ticket = ticketForOrg(parentId, organizationId);
      const visibility = ticket && canSeeTicket(user.id, organizationId, ticket, member.role);
      if (!ticket || !visibility?.full || (mode === 'write' && ticket.requester_id !== user.id && member.role !== 'admin')) return null;
      return ticket.id;
    }
    if (entity === 'feature') {
      const feature = db.prepare('SELECT f.*,p.org_id FROM portal_features f JOIN portal_projects p ON p.id=f.project_id WHERE f.id=? AND p.org_id=?').get(parentId, organizationId);
      if (!feature || !canSeeFeature(user.id, feature, member.role) || (mode === 'write' && feature.requester_id !== user.id && member.role !== 'admin')) return null;
      return feature.id;
    }
    return null;
  }

  return { router, staffRouter, resolveReferral, authenticate, authorizeAttachment, softwareRequests, canReceiveProjectUpdate };
}
