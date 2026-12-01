import { handOffEmail, httpsUrl } from './email-adapter.mjs';

export function registerStaffEmail(app, db, {
  destination = process.env.PORTAL_NOTIFICATION_WEBHOOK_URL,
  token = process.env.PORTAL_NOTIFICATION_WEBHOOK_TOKEN,
  request = fetch, now = Date.now,
} = {}) {
  const endpoint = httpsUrl(destination);
  db.exec(`CREATE TABLE IF NOT EXISTS staff_email (
    id TEXT PRIMARY KEY, lead_id TEXT REFERENCES leads(id), recipient TEXT NOT NULL, subject TEXT NOT NULL,
    body TEXT NOT NULL, status TEXT NOT NULL, version INTEGER NOT NULL, actor TEXT NOT NULL,
    updated_at TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, next_attempt INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS staff_email_delivery ON staff_email(status,next_attempt);`);
  const columns = 'id,lead_id AS leadId,recipient,subject,status,version,actor,updated_at AS updatedAt';
  const read = db.prepare('SELECT ' + columns + ',body FROM staff_email WHERE id=?');
  app.get('/api/admin/email', (_, res) => res.json({
    deliveryEnabled: Boolean(endpoint),
    messages: db.prepare('SELECT ' + columns + ' FROM staff_email ORDER BY updated_at DESC,id').all(),
  }));
  app.get('/api/admin/email/:id', (req, res) => {
    const item = read.get(req.params.id);
    return item ? res.json(item) : res.status(404).json({ error: 'Email not found.' });
  });

  app.post('/api/admin/email/:id', (req, res) => {
    const id = req.params.id;
    const { action, version, recipient, subject, body, leadId = null } = req.body || {};
    if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id) || !Number.isSafeInteger(version) || version < 0 ||
        !['save','send','retry'].includes(action)) return res.status(400).json({ error: 'Invalid email request.' });
    if (action !== 'save' && !endpoint) return res.status(409).json({ error: 'Email delivery is not configured.' });
    if (action !== 'retry' && (typeof recipient !== 'string' || recipient.length > 254 || /[\r\n]/.test(recipient) ||
        typeof subject !== 'string' || subject.length > 200 || /[\r\n]/.test(subject) || typeof body !== 'string' || body.length > 12000 ||
        (leadId !== null && typeof leadId !== 'string'))) return res.status(400).json({ error: 'Check the recipient, subject and message.' });
    if (action === 'send' && (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(recipient.trim()) || !subject.trim() || !body.trim())) {
      return res.status(400).json({ error: 'Enter one valid recipient, a subject and a message.' });
    }

    const timestamp = new Date(now()).toISOString();
    db.exec('BEGIN IMMEDIATE');
    try {
      const current = read.get(id);
      const same = current && current.recipient === recipient?.trim() && current.subject === subject?.trim() &&
        current.body === body && current.leadId === leadId;
      if (action === 'send' && same && current.status !== 'draft' && current.status !== 'failed') {
        db.exec('COMMIT'); return res.json(current);
      }
      if (version !== (current?.version || 0) || (action === 'retry' ? current?.status !== 'failed' : current && current.status !== 'draft')) {
        db.exec('ROLLBACK'); return res.status(409).json({ error: 'This message has changed. Reopen the latest copy.' });
      }
      if (action === 'retry') {
        db.prepare("UPDATE staff_email SET status='pending',attempts=0,next_attempt=0,version=version+1,updated_at=? WHERE id=?").run(timestamp,id);
      } else {
        if (leadId !== null) {
          const lead = db.prepare("SELECT json_extract(payload,'$.email') AS email FROM leads WHERE id=?").get(leadId);
          if (!lead || lead.email.toLowerCase() !== recipient.trim().toLowerCase()) {
            db.exec('ROLLBACK'); return res.status(400).json({ error: 'Use the email address on the linked enquiry.' });
          }
        }
        db.prepare(`INSERT INTO staff_email(id,lead_id,recipient,subject,body,status,version,actor,updated_at)
          VALUES(?,?,?,?,?,?,1,?,?) ON CONFLICT(id) DO UPDATE SET lead_id=excluded.lead_id,recipient=excluded.recipient,
          subject=excluded.subject,body=excluded.body,status=excluded.status,version=staff_email.version+1,actor=excluded.actor,updated_at=excluded.updated_at`)
          .run(id,leadId,recipient.trim(),subject.trim(),body,action === 'send' ? 'pending' : 'draft',req.staff.email || req.role,timestamp);
      }
      const saved = read.get(id);
      db.exec('COMMIT'); res.json(saved);
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  });

  return async function deliverStaffEmail() {
    if (!endpoint) return;
    const pending = db.prepare("SELECT * FROM staff_email WHERE status='pending' AND next_attempt<=? ORDER BY updated_at LIMIT 25").all(now());
    for (const item of pending) {
      const lease = now() + 60_000;
      const claimed = db.prepare("UPDATE staff_email SET next_attempt=? WHERE id=? AND status='pending' AND next_attempt<=?").run(lease,item.id,now());
      if (!claimed.changes) continue;
      const attempts = item.attempts + 1;
      const result = await handOffEmail({ endpoint,token,request,id:item.id,attempts,now,
        message:{ to:item.recipient,subject:item.subject,text:item.body } });
      const timestamp = new Date(now()).toISOString();
      db.exec('BEGIN IMMEDIATE');
      try {
        const updated = db.prepare(`UPDATE staff_email SET status=?,attempts=?,next_attempt=?,updated_at=?,version=version+1
          WHERE id=? AND status='pending' AND next_attempt=?`).run(result.status,attempts,result.next,timestamp,item.id,lease);
        if (updated.changes && item.lead_id && result.status === 'handedOff') {
          db.prepare('INSERT INTO lead_history(lead_id,actor,detail,created_at) VALUES(?,?,?,?)')
            .run(item.lead_id,item.actor,'Email accepted by provider: ' + item.subject,timestamp);
          db.prepare(`INSERT INTO lead_work(lead_id,first_reply,version) VALUES(?,?,1) ON CONFLICT(lead_id)
            DO UPDATE SET first_reply=coalesce(lead_work.first_reply,excluded.first_reply),version=lead_work.version+1`).run(item.lead_id,timestamp);
        }
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    }
  };
}
