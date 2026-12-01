const stages = new Set(['new', 'assigned', 'contacted', 'qualified', 'closed']);
function calendarDate(value) {
  const date = new Date(value);
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

export function registerEnquiries(app, db, audit) {
  db.exec(`CREATE TABLE IF NOT EXISTS lead_work (
    lead_id TEXT PRIMARY KEY REFERENCES leads(id), follow_up TEXT, meeting TEXT, first_reply TEXT,
    version INTEGER NOT NULL DEFAULT 0, org_id TEXT, project_id TEXT);
    CREATE TABLE IF NOT EXISTS lead_history (
    id INTEGER PRIMARY KEY, lead_id TEXT NOT NULL REFERENCES leads(id), actor TEXT, detail TEXT, created_at TEXT);
    CREATE INDEX IF NOT EXISTS lead_history_by_lead ON lead_history(lead_id,id);`);
  const select = `SELECT l.*, w.follow_up AS followUp, w.meeting, w.first_reply AS firstReply,
    coalesce(w.version,0) AS version, w.org_id AS orgId, w.project_id AS projectId
    FROM leads l LEFT JOIN lead_work w ON l.id=w.lead_id`;
  function present(row) {
    const { payload, request_id, fingerprint, meeting, ...work } = row;
    const data = JSON.parse(payload);
    return { ...data, ...work, bookingStatus: meeting || data.bookingStatus };
  }
  app.get('/api/admin/leads', (_, res) => res.json(db.prepare(select + ' ORDER BY l.created_at DESC').all().map(present)));
  app.get('/api/admin/leads/:id/history', (req, res) => res.json(db.prepare(
    'SELECT id, actor, detail, created_at FROM lead_history WHERE lead_id=? ORDER BY id DESC'
  ).all(req.params.id)));
  app.post('/api/admin/leads/:id', (req, res) => {
    const b = req.body || {};
    const owner = typeof b.owner === 'string' && b.owner.trim();
    if (!owner || owner.length > 200 || !stages.has(b.status) ||
        (b.followUp && !calendarDate(b.followUp)) ||
        (b.note != null && (typeof b.note !== 'string' || b.note.length > 3000)) ||
        (b.contactLogged != null && typeof b.contactLogged !== 'boolean')) {
      return res.status(400).json({ error: 'Check the owner, status, follow-up date and note.' });
    }
    const id = req.params.id;
    db.exec('BEGIN IMMEDIATE');
    try {
      const row = db.prepare(select + ' WHERE l.id=?').get(id);
      if (!row) { db.exec('ROLLBACK'); return res.status(404).json({ error: 'Enquiry not found.' }); }
      const previous = present(row);
      if (b.version != null && b.version !== previous.version) {
        db.exec('ROLLBACK'); return res.status(409).json({ error: 'Another staff member updated this enquiry. Reload it before saving.' });
      }
      const meeting = b.bookingStatus ?? previous.bookingStatus;
      if (b.bookingStatus != null && !(previous.date ? ['requested','confirmed','declined'] : ['not-requested']).includes(meeting)) {
        db.exec('ROLLBACK'); return res.status(400).json({ error: 'Choose a valid decision for the requested meeting.' });
      }
      const followUp = b.followUp ?? previous.followUp;
      const actor = req.staff.email || req.role;
      const timestamp = new Date().toISOString();
      const changes = [];
      if (owner !== previous.owner) changes.push('Assigned to ' + owner);
      if (b.status !== previous.status) changes.push('Status changed to ' + b.status);
      if (meeting !== previous.bookingStatus) changes.push('Meeting ' + meeting);
      if ((followUp || null) !== previous.followUp) changes.push(followUp ? 'Follow up on ' + followUp : 'Follow-up cleared');
      if (b.contactLogged) changes.push('Customer reply logged');
      if (b.note?.trim()) changes.push(b.note.trim());
      if (changes.length) {
        db.prepare('UPDATE leads SET owner=?,status=? WHERE id=?').run(owner, b.status, id);
        db.prepare(`INSERT INTO lead_work(lead_id,follow_up,meeting,first_reply,version) VALUES(?,?,?,?,1)
          ON CONFLICT(lead_id) DO UPDATE SET follow_up=excluded.follow_up,meeting=excluded.meeting,
          first_reply=coalesce(lead_work.first_reply,excluded.first_reply),version=lead_work.version+1`)
          .run(id, followUp || null, meeting || null, b.contactLogged ? timestamp : null);
        db.prepare('INSERT INTO lead_history(lead_id,actor,detail,created_at) VALUES(?,?,?,?)').run(id,actor,changes.join('\n'),timestamp);
        audit(actor,'lead.updated',id);
      }
      const updated = present(db.prepare(select + ' WHERE l.id=?').get(id));
      db.exec('COMMIT');
      res.json({ ok: true, lead: updated });
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  });
  app.get('/api/admin/due-tickets', (_, res) => {
    res.json(db.prepare(`SELECT t.public_id AS id,t.org_id AS orgId,t.title,o.name AS organization,t.assignee_label AS owner,
      CASE WHEN t.first_response_at IS NULL AND t.response_due_at IS NOT NULL THEN t.response_due_at ELSE t.next_update_at END AS due
      FROM portal_tickets t JOIN portal_organizations o ON o.id=t.org_id
      WHERE t.closed_at IS NULL AND t.status != 'Closed' AND t.merged_into_id IS NULL AND due<=? ORDER BY due`).all(new Date().toISOString()));
  });
}
