import { policyVersion } from '../shared/legal.mjs';
import { injectLegalContent } from '../shared/legal-html.mjs';
import { registerBlogSearch } from './blog-search.mjs';
import { readBlog } from '../shared/blog-format.mjs';
import { registerBlogMedia } from './blog-media.mjs';
import { reportDayStart } from '../shared/report-days.mjs';
import { registerStaffEmail } from './staff-email.mjs';
import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { catalog } from './catalog.mjs';
import { createStaffAuth } from './staff-auth.mjs';
import { registerEnquiries } from './staff-enquiries.mjs';
import { createPortal } from './portal.mjs';
import { createPortalStaffAccess } from './portal-staff-access.mjs';
import { createPortalNotifications } from './portal-notifications.mjs';
import { createPortalAttachments } from './portal-attachments.mjs';
import { blogPosts, mergeBlogPosts } from '../shared/blog.mjs';
import { injectBlogContent } from '../shared/blog-html.mjs';
import { injectResourceContent } from '../shared/resource-html.mjs';
import { getSitemapEntries, sitemapPath } from '../shared/sitemap.mjs';
import { injectSitemapContent } from '../shared/sitemap-html.mjs';
import { mergeResources, resourceBlocks, resourcesPath, starterResources } from '../shared/resources.mjs';
import { pageDefinitions, logoNames } from '../shared/site-pages.mjs';
import { projects } from '../shared/projects.mjs';
import { appDetails } from '../shared/apps.mjs';
import { DEFAULT_SITE_ORIGIN, contactRedirect, getPageMetadata, injectMetadata, isRetiredPublicPath, isWorkspacePath } from '../shared/metadata.mjs';

const publicKinds = "'service','solution','training','program','blog','resource','project','app','page'";
const editableKinds = ['service','solution','insight','work','training','program','blog','resource','project','app','page'];
const starterResourceSlugs = new Set(starterResources.map(resource => resource.slug));
const fixedCatalogSlugs = {
  page: new Set(pageDefinitions.map(page => page.slug)),
  project: new Set(projects.map(({ id }) => `project-${id}`)),
  app: new Set(appDetails.map(({ id }) => `app-${id}`)),
};
const alertActions = "'client.changes_requested','portal.feature_requested','portal.critical_ticket','lead.created','content.draft','content.published','content.archived'";

export function createApp({
  database = process.env.DATABASE_PATH || 'data/evolvelabx.sqlite',
  adminToken = process.env.ADMIN_TOKEN,
  editorToken = process.env.EDITOR_TOKEN,
  production = process.env.NODE_ENV === 'production',
  portalNotifications = {},
  portalGoogle = {},
  softwareRequests = process.env.PORTAL_SOFTWARE_REQUESTS ? process.env.PORTAL_SOFTWARE_REQUESTS === '1' : !production,
  softwarePublicEntry = process.env.PORTAL_SOFTWARE_PUBLIC_ENTRY ? process.env.PORTAL_SOFTWARE_PUBLIC_ENTRY === '1' : !production,
  blogSearch = {},
  cloudflare = {
    teamDomain: process.env.CLOUDFLARE_ACCESS_TEAM_DOMAIN,
    adminUrl: process.env.CLOUDFLARE_ACCESS_ADMIN_URL,
    audience: process.env.CLOUDFLARE_ACCESS_AUD,
    adminEmails: process.env.CLOUDFLARE_ACCESS_ADMIN_EMAILS,
    editorEmails: process.env.CLOUDFLARE_ACCESS_EDITOR_EMAILS,
  },
} = {}) {
  if (database !== ':memory:') mkdirSync(dirname(resolve(database)), { recursive: true });
  const db = new DatabaseSync(database);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS staff_role_limits (email TEXT PRIMARY KEY, role TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, request_id TEXT UNIQUE, fingerprint TEXT, created_at TEXT, owner TEXT, status TEXT, payload TEXT);
    CREATE TABLE IF NOT EXISTS content (slug TEXT PRIMARY KEY, kind TEXT, title TEXT, summary TEXT, body TEXT, status TEXT, updated_at TEXT);
    CREATE TABLE IF NOT EXISTS blog_drafts (slug TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS revisions (id INTEGER PRIMARY KEY, slug TEXT, actor TEXT, payload TEXT, created_at TEXT);
    CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, actor TEXT, action TEXT, entity TEXT, created_at TEXT);
    CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, name TEXT, path TEXT, campaign TEXT, created_at TEXT);
    CREATE TABLE IF NOT EXISTS outbox (id INTEGER PRIMARY KEY, lead_id TEXT, attempts INTEGER DEFAULT 0, sent INTEGER DEFAULT 0, next_attempt INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS notification_reads (staff TEXT NOT NULL, audit_id INTEGER NOT NULL, PRIMARY KEY (staff, audit_id));
    CREATE TABLE IF NOT EXISTS notification_watermarks (staff TEXT PRIMARY KEY, seen_through INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS audit_notification_action ON audit(action, id);`);
  if (!db.prepare('PRAGMA table_info(content)').all().some(column => column.name === 'activity_date')) {
    db.exec('ALTER TABLE content ADD COLUMN activity_date TEXT');
  }
  if (!db.prepare('PRAGMA table_info(content)').all().some(column => column.name === 'fields')) {
    db.exec("ALTER TABLE content ADD COLUMN fields TEXT NOT NULL DEFAULT '{}'");
  }
  const decodeContent = row => ({ ...row, fields: JSON.parse(row.fields || '{}') });
  const publicContent = row => {
    const item = decodeContent(row);
    if (item.kind === 'blog') delete item.fields.focusKeyword;
    return item;
  };
  const portalStaffAccess = createPortalStaffAccess(db);
  const staffAuth = createStaffAuth({
    adminToken, editorToken, production, cloudflare,
    roleLimit: email => db.prepare('SELECT role FROM staff_role_limits WHERE email=?').get(email)?.role,
    portalAccess: portalStaffAccess.hasAccess, publicUrl: process.env.APP_URL || DEFAULT_SITE_ORIGIN,
  });
  const notifications = createPortalNotifications(db, {
    publicOrigin: process.env.APP_URL || DEFAULT_SITE_ORIGIN,
    getRecipient(orgId, userId, path, kind) {
      if (['software_received', 'software_updated'].includes(kind)) return portal.softwareRequests.requesterEmail(userId, path);
      if (kind === 'project_update' && !portal.canReceiveProjectUpdate(orgId, userId, path)) return undefined;
      return db.prepare(`SELECT u.email FROM portal_users u JOIN portal_memberships m ON m.user_id=u.id
        WHERE u.id=? AND m.org_id=? AND m.active=1 AND u.disabled=0`).get(userId, orgId)?.email;
    },
    isInvitationActive(orgId, token, email) {
      const tokenHash = createHash('sha256').update(token).digest('hex');
      return Boolean(db.prepare('SELECT 1 FROM portal_invites WHERE org_id=? AND token_hash=? AND email=? AND used_at IS NULL AND expires_at>?')
        .get(orgId, tokenHash, email, new Date().toISOString()));
    },
    isChallengeActive: (...args) => portal.softwareRequests.isChallengeActive(...args),
    ...portalNotifications,
  });
  const portal = createPortal({ db, production, notifications, softwareRequests, softwarePublicEntry, google: portalGoogle, staffAccess: portalStaffAccess, staffRoster: staffAuth.roster, notifyStaff: (...args) => audit(...args) });
  const files = createPortalAttachments(db);
  const attachmentRoutes = files.router({ authorize: (...args) => portal.authorizeAttachment(...args) });
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy': "default-src 'self'; img-src 'self' https://i.ytimg.com data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self'; connect-src 'self' ws:; frame-src 'self' https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'" });
    if (production) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin) {
      const allowed = new URL(process.env.APP_URL || DEFAULT_SITE_ORIGIN).origin;
      const dev = !production && /^http:\/\/(localhost|127\.0\.0\.1):300[0-9]$/.test(req.headers.origin);
      const staff = /^\/api\/admin(?:\/|$)/i.test(req.path) && req.headers.origin === staffAuth.origin;
      if (req.headers.origin !== allowed && !dev && !staff) return res.status(403).json({ error: 'This request origin is not allowed.' });
    }
    next();
  });
  const contentJson = express.json({ limit:'1mb' });
  const apiJson = express.json({ limit:'32kb' });
  app.use((req,res,next) => (/^\/api\/admin\/content\/?$/i.test(req.path) ? contentJson : apiJson)(req,res,next));
  const limits = new Map();
  app.use('/api', (req, res, next) => {
    const googleEntry = ['/portal/auth/google', '/portal/auth/google/'].includes(req.path.toLowerCase());
    if (req.method === 'GET' && !req.path.startsWith('/admin') && !googleEntry) return next();
    const surface = /^\/admin\/portal(?:\/|$)/.test(req.path) ? 'portal-staff' :
      /^\/portal(?:\/|$)/.test(req.path) ? 'portal-client' : 'website';
    const key = `${req.socket.remoteAddress}:${googleEntry ? 'portal-google' : surface}`;
    const now = Date.now();
    for (const [ip, value] of limits) if (now > value.until) limits.delete(ip);
    const entry = limits.get(key) || { count: 0, until: now + 60000 };
    limits.set(key, entry);
    if (++entry.count > 50) return res.status(429).set('Retry-After', '60').json({ error: 'Too many requests. Please try again in a minute.' });
    next();
  });
  const audit = (actor, action, entity) => db.prepare('INSERT INTO audit(actor,action,entity,created_at) VALUES(?,?,?,?)').run(actor, action, entity, new Date().toISOString());
  app.get('/api/staff-auth', staffAuth.config);
  app.use('/api/admin', staffAuth.guard);
  const blogMedia = registerBlogMedia(app, db);
  registerBlogSearch(app, db, blogSearch);
  app.get('/api/admin/settings', (_,res) => res.json({ roster: staffAuth.roster(),
    activity: db.prepare("SELECT actor,action,entity,created_at FROM audit WHERE action IN ('content.published','content.archived','staff.access_changed') ORDER BY id DESC LIMIT 40").all(),
  }));
  app.post('/api/admin/settings/access', (req,res) => {
    const { email, role } = req.body || {};
    const entry = staffAuth.roster().find(row => row.email === email);
    if (!req.staff.email || !entry || entry.email === req.staff.email || ![entry.assigned,'editor','disabled'].includes(role))
      return res.status(400).json({ error: 'Choose another configured staff member and an allowed role.' });
    db.exec('BEGIN IMMEDIATE');
    try {
      if (role === entry.assigned) db.prepare('DELETE FROM staff_role_limits WHERE email=?').run(email);
      else db.prepare('INSERT OR REPLACE INTO staff_role_limits(email,role) VALUES(?,?)').run(email,role);
      audit(req.staff.email,'staff.access_changed',email + ' · ' + role);
      db.exec('COMMIT');
    } catch(error) { db.exec('ROLLBACK'); throw error; }
    res.json({ ok:true });
  });
  app.get('/api/admin/session', (req, res) => res.json(req.staff));
  app.use('/api/portal/files', portal.authenticate, attachmentRoutes);
  app.use('/api/admin/portal/files', attachmentRoutes);
  app.use('/api/portal', portal.router);
  app.use('/api/admin/portal', portal.staffRouter);
  const text = (v, max = 200) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  app.get('/api/health', (_, res) => res.json({ status: 'ok' }));
  app.post('/api/leads', (req, res) => {
    const b = req.body || {};
    const data = Object.fromEntries(['name','email','company','country','interest','message','budget','date','time','timezone','intent','project','source','campaign'].map(key => [key, text(b[key], key === 'message' ? 5000 : 200)]));
    const errors = {};
    const quickMessage = data.interest === 'other' && ['contact', 'question', 'privacy'].includes(data.intent);
    const requiredFields = ['name', 'email', 'interest', 'message'];
    if (!quickMessage) requiredFields.push('company', 'country');
    for (const key of requiredFields) if (data[key].length < 2) errors[key] = 'Please complete this field.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Enter a valid business email.';
    const messageMinimum = quickMessage ? 8 : 20;
    if (data.message.length < messageMinimum) errors.message = `Please enter at least ${messageMinimum} characters.`;
    if (!['consulting','software','automation','websites','training','hospitality','partnership','other'].includes(data.interest)) errors.interest = 'Select a listed service.';
    if (b.consent !== true) errors.consent = 'Please acknowledge the privacy notice.';
    if (b.website) errors.website = 'Submission could not be accepted.';
    if (!/^[\w-]{8,100}$/.test(b.requestId || '')) errors.requestId = 'Refresh the page and try again.';
    if (data.date && (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !Number.isFinite(Date.parse(data.date)) || data.date < new Date().toISOString().slice(0,10))) errors.date = 'Choose a future date.';
    if (data.date && Number.isFinite(Date.parse(data.date)) && new Date(data.date).toISOString().slice(0,10) !== data.date) errors.date = 'Choose a valid calendar date.';
    if (data.date && !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time)) errors.time = 'Choose your preferred time.';
    if (data.date) { try { new Intl.DateTimeFormat('en', { timeZone: data.timezone }); } catch { errors.timezone = 'Choose a valid time zone.'; } }
    if (Object.keys(errors).length) return res.status(400).json({ error: 'Please check the highlighted fields.', fields: errors });
    const fingerprint = createHash('sha256').update(JSON.stringify([data.email.toLowerCase(), data.message, data.interest, data.date, data.time, data.timezone, ...(data.project ? [data.project] : []), ...(data.intent === 'privacy' ? ['privacy'] : [])])).digest('hex');
    const existing = db.prepare("SELECT * FROM leads WHERE request_id=? OR (fingerprint=? AND created_at>?)").get(b.requestId, fingerprint, new Date(Date.now()-86400000).toISOString());
    if (existing) return res.json({ id: existing.id, bookingStatus: JSON.parse(existing.payload).bookingStatus, duplicate: true });
    const id = `EVX-${randomUUID().slice(0,8).toUpperCase()}`;
    const referralOrganizationId = typeof b.referralCode === 'string' && portal.resolveReferral(b.referralCode);
    const owner = referralOrganizationId ? 'commercial' : data.interest === 'training' ? 'training' : data.interest === 'partnership' ? 'partnerships' : 'advisory';
    const payload = { ...data, ...(referralOrganizationId && { source: '/refer', referralOrganizationId }), consent: true, consentVersion: policyVersion, bookingStatus: data.date ? 'requested' : 'not-requested' };
    db.exec('BEGIN');
    try {
      db.prepare('INSERT INTO leads VALUES(?,?,?,?,?,?,?)').run(id, b.requestId, fingerprint, new Date().toISOString(), owner, 'new', JSON.stringify(payload));
      if (data.intent !== 'privacy') db.prepare('INSERT INTO outbox(lead_id) VALUES(?)').run(id);
      audit('visitor', 'lead.created', id);
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    res.status(201).json({ id, bookingStatus: payload.bookingStatus });
  });
  app.get('/api/content', (_, res) => res.json([
    ...db.prepare(`SELECT * FROM content WHERE status='published' AND kind IN (${publicKinds}) ORDER BY updated_at DESC`).all().map(publicContent),
    ...db.prepare("SELECT slug,kind,status FROM content WHERE status='archived' AND kind IN ('service','solution','blog','resource','project','app')").all(),
  ].filter(item => item.kind !== 'app' || fixedCatalogSlugs.app.has(item.slug))));
  const getBlogDraft = db.prepare('SELECT payload,updated_at FROM blog_drafts WHERE slug=?');
  const withBlogDraft = item => {
    const draft = item.kind === 'blog' && getBlogDraft.get(item.slug);
    return draft ? { ...item, workingDraft: JSON.parse(draft.payload) } : item;
  };
  app.get('/api/admin/content', (_, res) => res.json(db.prepare('SELECT * FROM content ORDER BY updated_at DESC').all().map(row => withBlogDraft(decodeContent(row)))));
  app.get('/api/admin/revisions/:slug', (req, res) => res.json(db.prepare('SELECT * FROM revisions WHERE slug=? ORDER BY id DESC').all(req.params.slug)));
  app.post('/api/admin/content', (req, res) => {
    const b = req.body || {};
    if (typeof b.slug !== 'string' || !/^[a-z0-9-]{1,100}$/.test(b.slug) || !editableKinds.includes(b.kind) || !text(b.title) || (b.kind === 'blog' ? typeof b.body !== 'string' || b.body.length > 100000 || (b.status === 'published' && !b.body.trim()) : !['app','page'].includes(b.kind) && !text(b.body,20000)) || !['draft','published','archived'].includes(b.status)) return res.status(400).json({ error: 'Provide valid content details and status.' });
    const previous = db.prepare('SELECT * FROM content WHERE slug=?').get(b.slug);
    if (req.role === 'editor' && (b.status !== 'draft' || (previous && previous.status !== 'draft'))) return res.status(403).json({ error: 'Only administrators can publish, archive or replace published or archived content.' });
    const reserved = Object.entries(fixedCatalogSlugs).find(([, slugs]) => slugs.has(b.slug))?.[0];
    if ((b.kind !== 'blog' && blogPosts.some(post => post.slug === b.slug)) || (reserved && reserved !== b.kind) || (Object.hasOwn(fixedCatalogSlugs, b.kind) && reserved !== b.kind)
      || (b.kind !== 'resource' && starterResourceSlugs.has(b.slug))
      || (b.kind === 'resource' && (catalog[`/services/${b.slug}`] || catalog[`/solutions/${b.slug}`]))
      || (previous && previous.kind !== b.kind && ['blog','resource','project','app'].some(kind => kind === b.kind || kind === previous.kind))) {
      return res.status(409).json({ error: 'Choose a slug that belongs to this content type.' });
    }
    const body = text(b.body, b.kind === 'blog' ? 100000 : 20000);
    if (b.kind === 'resource' && (b.body.length > 20000 || (b.status === 'published' &&
      (!text(b.summary,500) || !resourceBlocks(body).some(block => block.type === 'paragraph' || block.type === 'list'))))) {
      return res.status(400).json({ error: 'Provide a short description and readable resource content within 20,000 characters.' });
    }
    const projectFields = b.kind === 'project' ? body.split(/\r?\n/).map(field => field.trim()) : null;
    if (projectFields && (projectFields.length !== 3 || projectFields.some(field => !field))) {
      return res.status(400).json({ error: 'Provide the website, staff workspace and connected tools descriptions.' });
    }
    const isActivity = b.kind === 'training' || b.kind === 'program';
    const wasActivity = previous?.kind === 'training' || previous?.kind === 'program';
    if ((previous && previous.kind !== b.kind && (isActivity || wasActivity)) ||
        (isActivity && (catalog[`/services/${b.slug}`] || catalog[`/solutions/${b.slug}`]))) {
      return res.status(409).json({ error: 'This slug belongs to other content. Choose a unique slug.' });
    }
    const activityDate = isActivity ? text(b.activity_date, 30) : '';
    if (isActivity && (activityDate || b.status === 'published')) {
      const parsed = new Date(activityDate);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(activityDate) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== activityDate) {
        return res.status(400).json({ error: 'Provide a valid activity date before publishing.' });
      }
    }
    const fields = b.fields ?? JSON.parse(previous?.fields || '{}');
    const list = (values, choices) => Array.isArray(values) && values.length <= choices.length &&
      new Set(values).size === values.length && values.every(value => choices.includes(value));
    const allowed = b.slug === 'page-home' ? ['logos','featured'] : b.kind === 'training' ? ['registration']
      : b.kind === 'project' ? ['caseStudy','screenshots'] : b.kind === 'blog' ? ['seoTitle','seoDescription','focusKeyword','coverImage','coverAlt'] : [];
    const registration = typeof fields?.registration === 'string' ? URL.parse(fields.registration) : null;
    if (!fields || typeof fields !== 'object' || Array.isArray(fields) || Object.keys(fields).some(key => !allowed.includes(key)) ||
        ('logos' in fields && !list(fields.logos,logoNames)) ||
        ('featured' in fields && !list(fields.featured,projects.map(project => project.id))) ||
        ('registration' in fields && (typeof fields.registration !== 'string' || fields.registration.length > 2000 ||
          (fields.registration && (registration?.protocol !== 'https:' || registration.username || registration.password)))) ||
        ('caseStudy' in fields && (typeof fields.caseStudy !== 'string' || fields.caseStudy.length > 5000)) ||
        ('screenshots' in fields && (!Array.isArray(fields.screenshots) || fields.screenshots.length !== 3 ||
          fields.screenshots.some(value => typeof value !== 'string' || (value && !/^\/media\/[a-zA-Z0-9_/-]+\.(?:webp|png|jpe?g)$/.test(value)))))) {
      return res.status(400).json({ error: 'Check the page fields, image paths or registration link.' });
    }
    if (b.kind === 'page' && b.status === 'archived') return res.status(400).json({ error: 'This permanent site page cannot be archived.' });
    const blogFieldLimits = { seoTitle:120, seoDescription:320, focusKeyword:100, coverImage:100, coverAlt:240 };
    if (b.kind === 'blog' && Object.entries(fields).some(([key,value]) => typeof value !== 'string' || value.length > blogFieldLimits[key])) {
      return res.status(400).json({error:'Check the search and cover image fields.'});
    }
    const imageIds = b.kind === 'blog' ? blogMedia.imageIds(body,fields.coverImage) : [];
    if (b.kind === 'blog' && b.status === 'published' && (!text(b.summary,500) || !readBlog(body)?.some(block => 'text' in block && block.text.trim() || block.type === 'image' || block.type === 'table' && block.rows.some(row=>row.some(cell=>cell.trim()))))) {
      return res.status(400).json({error:'Add a short description and article content before publishing.'});
    }
    if (!imageIds) return res.status(400).json({error:'Check the article blocks, table sizes and uploaded images.'});
    const working = b.kind === 'blog' ? getBlogDraft.get(b.slug) : null;
    const lastSavedAt = Date.parse(working?.updated_at || previous?.updated_at || '');
    const updatedAt = new Date(Math.max(Date.now(), Number.isFinite(lastSavedAt) ? lastSavedAt + 1 : 0)).toISOString();
    const item = { slug: b.slug, kind: b.kind, title: text(b.title), summary: text(b.summary,500), body: projectFields ? projectFields.join('\n') : body, status: b.status, updated_at: updatedAt, activity_date: activityDate || null, fields };
    const staged = b.kind === 'blog' && b.status === 'draft' && ['published','archived'].includes(previous?.status);
    let response = item;
    db.exec('BEGIN IMMEDIATE');
    try {
      if (Object.hasOwn(b, 'expected_updated_at')) {
        const current = db.prepare('SELECT updated_at FROM content WHERE slug=?').get(item.slug);
        if (b.expected_updated_at !== (getBlogDraft.get(item.slug)?.updated_at ?? current?.updated_at ?? null)) {
          db.exec('ROLLBACK');
          return res.status(409).json({ code: 'content_conflict', error: 'A newer version was saved. Reload the saved entry before applying your changes.' });
        }
      }
      if (staged) {
        db.prepare('INSERT OR REPLACE INTO blog_drafts VALUES(?,?,?)').run(item.slug,JSON.stringify(item),item.updated_at);
        response = { ...decodeContent(previous), workingDraft: item };
      } else {
        db.prepare('INSERT OR REPLACE INTO content(slug,kind,title,summary,body,status,updated_at,activity_date,fields) VALUES(?,?,?,?,?,?,?,?,?)').run(item.slug,item.kind,item.title,item.summary,item.body,item.status,item.updated_at,item.activity_date,JSON.stringify(fields));
        if (b.kind === 'blog') {
          db.prepare('DELETE FROM blog_drafts WHERE slug=?').run(item.slug);
          blogMedia.publish(item.slug,item.status === 'published' ? imageIds : []);
        }
      }
      const actor = req.staff.email || req.role;
      db.prepare('INSERT INTO revisions(slug,actor,payload,created_at) VALUES(?,?,?,?)').run(item.slug, actor, JSON.stringify(item), item.updated_at);
      audit(actor, `content.${item.status}`, item.slug);
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    res.status(201).json(response);
  });
  registerEnquiries(app, db, audit);
  const deliverStaffEmail = registerStaffEmail(app, db, portalNotifications);
  app.post('/api/events', (req,res) => {
    const b = req.body || {};
    if (b.consent !== true || !['page_view','consultation_open','lead_submitted'].includes(b.name)) return res.status(400).json({ error:'Consent required.' });
    db.prepare('INSERT INTO events(name,path,campaign,created_at) VALUES(?,?,?,?)').run(b.name,text(b.path).split('?')[0],text(b.campaign,100),new Date().toISOString());
    res.status(204).end();
  });
  app.get('/api/admin/events', (req,res) => {
    const days = req.query.days;
    if (days !== undefined && !['7','30','90'].includes(days)) return res.status(400).json({ error: 'Choose a valid analytics period.' });
    const since = days ? new Date(reportDayStart(Number(days))).toISOString() : '';
    if (req.query.group === 'day') {
      return res.json(db.prepare(`SELECT date(created_at,'+1 hour') AS day,count(*) AS count FROM events
        WHERE name='page_view' AND created_at>=? GROUP BY day ORDER BY day`).all(since));
    }
    res.json(db.prepare('SELECT name,path,count(*) AS count FROM events WHERE created_at>=? GROUP BY name,path').all(since));
  });
  app.get('/api/admin/notifications', (req, res) => {
    const staff = req.staff.email || 'local-admin';
    const seen = db.prepare('SELECT seen_through FROM notification_watermarks WHERE staff=?').get(staff)?.seen_through || 0;
    const items = db.prepare(`
      SELECT a.id, a.action, a.entity, a.created_at, coalesce(c.title,p.name,f.title,t.title) AS title, (a.id <= ? OR r.audit_id IS NOT NULL) AS read
      FROM audit a LEFT JOIN notification_reads r ON r.audit_id = a.id AND r.staff = ?
      LEFT JOIN content c ON a.action LIKE 'content.%' AND c.slug = a.entity
      LEFT JOIN portal_projects p ON a.action='client.changes_requested' AND a.entity LIKE p.org_id || '/' || p.id || '/%'
      LEFT JOIN portal_features f ON a.action='portal.feature_requested' AND a.entity=f.org_id || '/' || f.id
      LEFT JOIN portal_tickets t ON a.action='portal.critical_ticket' AND a.entity=t.org_id || '/' || t.public_id
      WHERE a.action IN (${alertActions}) ORDER BY a.id DESC LIMIT 60
    `).all(seen, staff);
    const { unread } = db.prepare(`
      SELECT count(*) AS unread FROM audit a
      WHERE a.id > ? AND a.action IN (${alertActions})
        AND NOT EXISTS (SELECT 1 FROM notification_reads r WHERE r.staff=? AND r.audit_id=a.id)
    `).get(seen, staff);
    res.json({ items, unread });
  });
  app.post('/api/admin/notifications/read', (req, res) => {
    const { id, through } = req.body || {};
    const staff = req.staff.email || 'local-admin';
    const target = id ?? through;
    if (!Number.isSafeInteger(target) || target < 1 || (id != null && through != null)) {
      return res.status(400).json({ error: 'Select an existing notification.' });
    }
    if (!db.prepare(`SELECT id FROM audit WHERE id=? AND action IN (${alertActions})`).get(target)) {
      return res.status(404).json({ error: 'Notification not found.' });
    }
    if (through != null) {
      db.prepare(`INSERT INTO notification_watermarks(staff, seen_through) VALUES (?, ?)
        ON CONFLICT(staff) DO UPDATE SET seen_through=max(seen_through, excluded.seen_through)`).run(staff, through);
    } else {
      db.prepare('INSERT OR IGNORE INTO notification_reads(staff, audit_id) VALUES (?, ?)').run(staff, id);
    }
    res.json({ ok:true });
  });
  const sitemapRecords = db.prepare("SELECT kind, slug, title, status FROM content WHERE status IN ('published','archived') AND kind IN ('service','solution','project','blog','resource','app','program','training') ORDER BY updated_at DESC");
  const sitemapEntries = () => getSitemapEntries(catalog, sitemapRecords.all());
  app.get('/sitemap.xml', (_,res) => {
    const origin=process.env.APP_URL || DEFAULT_SITE_ORIGIN;
    const routes = [...sitemapEntries().keys()].filter(path => !isWorkspacePath(path));
    res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(path=>`<url><loc>${new URL(path,origin).href.replaceAll('&','&amp;')}</loc></url>`).join('')}</urlset>`);
  });
  app.get('/robots.txt', (_,res)=>res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${new URL('/sitemap.xml',process.env.APP_URL || DEFAULT_SITE_ORIGIN).href}`));
  app.use('/api', (_,res)=>res.status(404).json({error:'Endpoint not found.'}));
  app.get(/^\/contact(?:\.html)?\/?$/, (req,res) => res.redirect(308, contactRedirect(req.originalUrl)));
  // Generated static heads are for clean-URL hosting; live CMS routes stay authoritative.
  app.get('*.html', (req,res,next)=> {
    const canonical=req.path==='/index.html'?'/':req.path.slice(0,-5);
    if(!Object.hasOwn(catalog,canonical)&&canonical!=='/404')return next();
    const query=req.originalUrl.includes('?')?req.originalUrl.slice(req.originalUrl.indexOf('?')):'';
    res.redirect(308,canonical+query);
  });
  const staticFiles = express.static(resolve('dist'), { maxAge: '1h', index:false, redirect:false });
  app.use((req,res,next) => isRetiredPublicPath(req.path) ? next() : staticFiles(req,res,next));
  app.get('*', (req,res)=> {
    const path=req.path.replace(/\/$/,'')||'/';
    const [,section,slug,...extra]=path.split('/');
    const kind=({'training-sessions':'training','program-updates':'program',services:'service',solutions:'solution',projects:'project',apps:'app',blog:'blog',resources:'resource'})[section];
    const contentSlug = kind === 'project' || kind === 'app' ? `${kind}-${slug}` : slug;
    const stored = kind && slug && extra.length === 0 && (kind !== 'app' || fixedCatalogSlugs.app.has(contentSlug))
      ? db.prepare('SELECT * FROM content WHERE kind=? AND slug=?').get(kind,contentSlug) : null;
    const found=stored?.status==='archived'?false:!!catalog[path]||isWorkspacePath(path)||stored?.status==='published';
    const metadata=getPageMetadata(path,{origin:process.env.APP_URL || DEFAULT_SITE_ORIGIN,item:stored?.status==='published'?decodeContent(stored):undefined,found});
    const template=readFileSync(resolve('dist/index.html'),'utf8');
    let html=injectLegalContent(injectMetadata(template,metadata), path);
    if (path === sitemapPath) {
      html = injectSitemapContent(html, path, sitemapEntries());
    } else if (found && path === '/blog') {
      const entries = db.prepare("SELECT * FROM content WHERE kind='blog' AND status IN ('published','archived') ORDER BY updated_at DESC").all();
      html = injectBlogContent(html, path, { posts: mergeBlogPosts(entries) });
    } else if (found && kind === 'blog') {
      const post = stored?.status === 'published' ? decodeContent(stored) : blogPosts.find(entry => entry.slug === slug);
      html = injectBlogContent(html, path, { post });
    }
    if (found && path === resourcesPath) {
      const entries = db.prepare("SELECT * FROM content WHERE kind='resource' AND status IN ('published','archived')").all();
      html = injectResourceContent(html, path, { resources: mergeResources(entries) });
    } else if (found && kind === 'resource') {
      html = injectResourceContent(html, path, { resources: mergeResources(stored ? [stored] : []) });
    }
    if(metadata.robots.startsWith('noindex'))res.set('X-Robots-Tag','noindex');
    if(isWorkspacePath(path))res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
    res.status(found?200:404).type('html').send(html);
  });
  app.use((error,req,res,next)=> { console.error('Request failed:', error.code || error.type || 'internal'); res.status(error.type === 'entity.too.large' ? 413 : error instanceof SyntaxError ? 400 : 500).json({ error: 'Unable to process this request. Please try again.' }); });
  return { app, db, deliverStaffEmail, deliverPortalNotifications: notifications.deliver };
}

export async function deliverOutbox(db) {
  const endpoint = process.env.CRM_WEBHOOK_URL;
  if (!endpoint) return;
  if (!endpoint.startsWith('https://')) throw new Error('CRM webhook must use HTTPS');
  const rows = db.prepare('SELECT * FROM outbox WHERE sent=0 AND next_attempt<? LIMIT 10').all(Date.now());
  for (const row of rows) {
    const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(row.lead_id);
    try {
      const response = await fetch(endpoint, { method:'POST', headers:{'Content-Type':'application/json','Idempotency-Key':lead.id, ...(process.env.CRM_WEBHOOK_TOKEN ? { Authorization:`Bearer ${process.env.CRM_WEBHOOK_TOKEN}` } : {})}, body:JSON.stringify({ ...JSON.parse(lead.payload), id:lead.id, owner:lead.owner }), signal:AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('Delivery rejected');
      db.prepare('UPDATE outbox SET sent=1 WHERE id=?').run(row.id);
    } catch { db.prepare('UPDATE outbox SET attempts=attempts+1,next_attempt=? WHERE id=?').run(Date.now()+Math.min(3600000,30000*2**Math.min(row.attempts,7)),row.id); }
  }
}
