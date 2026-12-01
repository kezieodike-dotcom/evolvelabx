import { createHash, randomUUID } from 'node:crypto';
import express from 'express';
import sharp from 'sharp';

const formats = new Map([['image/png', 'png'], ['image/jpeg', 'jpeg'], ['image/webp', 'webp']]);
const maxUploadBytes = 2 * 1024 * 1024;

export function createPortalAttachments(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS portal_attachments (
    id TEXT PRIMARY KEY, org_id TEXT NOT NULL, entity TEXT NOT NULL, parent_id TEXT NOT NULL,
    digest TEXT NOT NULL, filename TEXT NOT NULL, bytes BLOB NOT NULL, created_at TEXT NOT NULL,
    UNIQUE (org_id, entity, parent_id, digest)
  );`);
  const listFiles = db.prepare('SELECT id,filename,length(bytes) AS size,created_at AS createdAt FROM portal_attachments WHERE org_id=? AND entity=? AND parent_id=? ORDER BY created_at');
  const getFile = db.prepare('SELECT id,filename,bytes FROM portal_attachments WHERE org_id=? AND entity=? AND parent_id=? AND id=?');
  const getDigest = db.prepare('SELECT id,filename,length(bytes) AS size,created_at AS createdAt FROM portal_attachments WHERE org_id=? AND entity=? AND parent_id=? AND digest=?');
  const insertFile = db.prepare('INSERT INTO portal_attachments(id,org_id,entity,parent_id,digest,filename,bytes,created_at) VALUES(?,?,?,?,?,?,?,?)');
  const keys = ({ organizationId, entity, parentId }) => [organizationId, entity, parentId];

  const list = scope => listFiles.all(...keys(scope));
  const read = (scope, fileId) => getFile.get(...keys(scope), fileId);

  async function save(scope, data, contentType, filename, canPersist) {
    const expected = formats.get(contentType);
    if (!expected || !Buffer.isBuffer(data) || data.length === 0 || data.length > maxUploadBytes) {
      throw Object.assign(new Error('Choose a PNG, JPEG, or WebP image under 2 MB.'), { status: 415 });
    }
    let bytes;
    try {
      const source = sharp(data, { animated: false, limitInputPixels: 12_000_000, failOn: 'warning' });
      const meta = await source.metadata();
      if (meta.format !== expected || (meta.pages ?? 1) > 1) throw new Error('Unsupported format');
      bytes = await source.rotate().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
    } catch {
      throw Object.assign(new Error('Choose a PNG, JPEG, or WebP image with a valid screenshot.'), { status: 415 });
    }
    if (canPersist && !canPersist()) throw Object.assign(new Error('Attachment record not found.'), { status: 404 });
    const digest = createHash('sha256').update(bytes).digest('hex');
    const existing = getDigest.get(...keys(scope), digest);
    if (existing) return existing;
    if (list(scope).length >= 5) throw Object.assign(new Error('This record already has five attachments.'), { status: 409 });
    const id = randomUUID();
    const base = String(filename || 'Screenshot').replace(/\.[a-z0-9]+$/i, '').replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 75) || 'Screenshot';
    const safeFilename = base + '.webp';
    const createdAt = new Date().toISOString();
    insertFile.run(id, ...keys(scope), digest, safeFilename, bytes, createdAt);
    return { id, filename: safeFilename, size: bytes.length, createdAt };
  }

  function router({ authorize }) {
    const routes = express.Router();
    const recordRoute = '/:orgId/:entity/:parentId';
    const resolveScope = mode => (req, res, next) => {
      if (!['ticket', 'feature'].includes(req.params.entity)) return res.status(404).json({ error: 'Attachment record not found.' });
      const parentId = authorize(req, req.params, mode);
      if (!parentId) return res.status(404).json({ error: 'Attachment record not found.' });
      req.attachmentScope = { organizationId: req.params.orgId, entity: req.params.entity, parentId };
      next();
    };
    routes.get(recordRoute, resolveScope('read'), (req, res) => res.json({ files: list(req.attachmentScope) }));
    routes.post(recordRoute, resolveScope('write'), express.raw({ limit: maxUploadBytes, type: [...formats.keys()] }), async (req, res, next) => {
      try {
        const contentType = (req.get('content-type') || '').split(';', 1)[0].toLowerCase();
        const attachment = await save(req.attachmentScope, req.body, contentType, req.query.filename,
          () => authorize(req, req.params, 'write') === req.attachmentScope.parentId);
        res.status(201).json({ attachment });
      } catch (error) {
        if (error.status) return res.status(error.status).json({ error: error.message });
        next(error);
      }
    });
    routes.get(recordRoute + '/:fileId', resolveScope('read'), (req, res) => {
      const file = read(req.attachmentScope, req.params.fileId);
      if (!file) return res.status(404).json({ error: 'Attachment not found.' });
      res.type('image/webp').set('Content-Disposition', `inline; filename="${file.filename}"`).send(Buffer.from(file.bytes));
    });
    return routes;
  }

  return { list, read, save, router };
}
