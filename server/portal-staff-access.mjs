const deliveryActions = new Set([
  'create_milestone', 'publish_update', 'add_project_update', 'submit_deliverable', 'update_milestone',
  'set_project_delivery',
  'set_milestone_status', 'set_feature_scope', 'set_feature_decision', 'decide_feature', 'reply_feature',
]);
const supportActions = new Set([
  'create_ticket', 'staff_create_ticket', 'create_bug', 'merge_ticket', 'assign_ticket',
  'set_ticket_status', 'reply_ticket', 'add_ticket_note', 'resolve_ticket', 'record_effort',
  'add_ticket_participant', 'remove_ticket_participant',
]);
const roles = new Set(['delivery', 'support', 'service', 'finance']);

export function createPortalStaffAccess(db) {
  db.exec('CREATE TABLE IF NOT EXISTS portal_staff_access(email TEXT NOT NULL,org_id TEXT NOT NULL,role TEXT NOT NULL,PRIMARY KEY(email,org_id))');
  if (!db.prepare('PRAGMA table_info(portal_staff_access)').all().some(column => column.name === 'project_id')) {
    db.exec('ALTER TABLE portal_staff_access ADD COLUMN project_id TEXT');
  }
  const grants = db.prepare('SELECT org_id,role FROM portal_staff_access WHERE email=?');
  const grant = db.prepare('SELECT role,project_id FROM portal_staff_access WHERE email=? AND org_id=?');

  function role(staff, orgId) {
    return staff?.role === 'admin' ? 'admin' : staff?.email ? grant.get(staff.email, orgId)?.role : undefined;
  }

  function canAct(staff, orgId, action) {
    const assigned = role(staff, orgId);
    if (assigned === 'admin') return true;
    if (assigned === 'delivery') return deliveryActions.has(action);
    if (assigned === 'support') return supportActions.has(action);
    if (assigned === 'service') return supportActions.has(action) || action === 'set_service_plan';
    return assigned === 'finance' && action === 'verify_service_payment';
  }

  return {
    role, canAct,
    project: (staff, orgId) => staff?.email ? grant.get(staff.email, orgId)?.project_id : null,
    hasAccess: email => Boolean(email && grants.get(email)),
    organizations(staff, all) {
      if (staff?.role === 'admin') return all;
      const allowed = new Set(staff?.email ? grants.all(staff.email).map(item => item.org_id) : []);
      return all.filter(org => allowed.has(org.id));
    },
    set(orgId, email, value, projectId) {
      if (value === 'remove') {
        db.prepare('DELETE FROM portal_staff_access WHERE email=? AND org_id=?').run(email, orgId);
      } else if (roles.has(value)) {
        db.prepare('INSERT INTO portal_staff_access(email,org_id,role,project_id) VALUES(?,?,?,?) ON CONFLICT(email,org_id) DO UPDATE SET role=excluded.role,project_id=excluded.project_id')
          .run(email, orgId, value, value === 'delivery' ? projectId || null : null);
      } else {
        throw Object.assign(new Error('Choose a valid client operations role.'), { status: 400 });
      }
    },
    list: orgId => db.prepare('SELECT a.email,a.role,p.name AS projectName FROM portal_staff_access a LEFT JOIN portal_projects p ON p.id=a.project_id WHERE a.org_id=? ORDER BY a.email').all(orgId),
  };
}
