import 'dotenv/config';
// Node 24 provides the local SQLite runtime; provider credentials stay server-side.
import { createApp, deliverOutbox } from './app.mjs';
const { app, db, deliverPortalNotifications, deliverStaffEmail } = createApp();
const server = app.listen(Number(process.env.API_PORT || 3001), process.env.HOST || '127.0.0.1', () => console.log(`Evolvelabx API: http://localhost:${process.env.API_PORT || 3001}`));
let delivery;
const timer = setInterval(() => {
  if (delivery) return;
  delivery = Promise.allSettled([deliverOutbox(db), deliverPortalNotifications(), deliverStaffEmail()]).then(([crm, portal, email]) => {
    if (email.status === 'rejected') console.error('Check staff email delivery.');
    if (crm.status === 'rejected') console.error('Check CRM configuration.');
    if (portal.status === 'rejected') console.error('Check portal notification configuration.');
  }).finally(() => { delivery = undefined; });
}, 30000);
function shutdown() {
  clearInterval(timer);
  server.close(async () => { await delivery; db.close(); process.exit(0); });
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
