import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { hotelDepartmentPreviews, projects, schoolProjectPreviews } from '../shared/projects.mjs';
import { escapeHtml } from '../shared/metadata.mjs';
import { schoolPreviewScreen } from './school-preview-screens.mjs';

const site = process.env.PROJECT_PREVIEW_URL || 'http://127.0.0.1:3002';
const output = resolve('public/media/project-previews');
const width = 960;
const height = 560;
const departmentsOnly = process.argv.includes('--hotel-departments');
const schoolModulesOnly = process.argv.includes('--school-modules');
const moduleOnly = departmentsOnly || schoolModulesOnly;
const baseScreens = ['website', 'workspace', 'connections'];
const screens = {
  hotel: ['Find a room', 'Front desk', 'Booking updates'],
  supermarket: ['Browse products', 'Store operations', 'Stock and checkout'],
  'online-store': ['Shop the collection', 'Orders and returns', 'Order updates'],
  restaurant: ['Book a table', 'Tables and orders', 'Guest confirmations'],
  events: ['Find an event', 'Guest check-in', 'Ticket delivery'],
  'beauty-wellness': ['Book an appointment', 'Appointment calendar', 'Booking reminders'],
  school: ['Explore admissions', 'School office', 'Parent updates'],
  organization: ['Send a request', 'Staff requests', 'Approval handoffs'],
  nonprofit: ['Support a campaign', 'Gifts and volunteers', 'Donor receipts'],
  clinics: ['Request an appointment', 'Clinic appointments', 'Visit reminders'],
  'learning-platform': ['Browse courses', 'Learner progress', 'Course completion'],
  associations: ['Explore membership', 'Members and renewals', 'Renewal reminders'],
  inventory: ['Check stock', 'Stock and transfers', 'Reorder alerts'],
  logistics: ['Track a delivery', 'Delivery desk', 'Parcel updates'],
  property: ['Find a property', 'Viewing requests', 'Viewing confirmations'],
  'field-services': ['Book a service', 'Job assignments', 'Customer updates'],
  manufacturing: ['Request a quote', 'Orders and dispatch', 'Stock and orders'],
  'hospitality-groups': ['Find a location', 'Branch reports', 'Location routing'],
  banking: ['Check a request', 'Review queue', 'Approval records'],
  'crypto-investment': ['Open your dashboard', 'Portfolio review', 'Reporting workflow'],
  cooperatives: ['Join as a member', 'Member contributions', 'Member statements'],
  insurance: ['Request a quote', 'Request review', 'Status updates'],
  'invoice-payments': ['Find your invoice', 'Invoices and balances', 'Payment receipts'],
  custom: ['Get started', 'Operations workspace', 'System handoffs'],
};
const palettes = {
  customer: ['#172b25', '#f3eadb', '#e6ae5a'],
  organization: ['#1c3835', '#e4efeb', '#6ea98e'],
  operations: ['#1e3244', '#e5edf5', '#759fcb'],
  finance: ['#272543', '#ece9f5', '#a490d6'],
};

const hotelDashboards = {
  kitchen: {
    title: 'Kitchen stock',
    description: 'Ingredients, deliveries and waste',
    metrics: [['Ingredients tracked', '64'], ['Below stock level', '6'], ['Deliveries today', '3']],
    table: 'Stock to check',
    columns: ['Ingredient', 'On hand', 'Reorder at', 'Status'],
    rows: [
      ['Tomatoes', '8 kg', '12 kg', 'Reorder'], ['Cooking oil', '22 L', '15 L', 'In stock'],
      ['Eggs', '7 trays', '10 trays', 'Reorder'], ['Fresh herbs', '4 kg', '3 kg', 'In stock'],
    ],
  },
  finance: {
    title: 'Guest accounts',
    description: 'Payments and end-of-day reconciliation',
    metrics: [['Payments today', '₦1.42m'], ['Open guest bills', '8'], ['Unmatched payments', '3']],
    table: 'Payment review',
    columns: ['Booking', 'Amount', 'Method', 'Status'],
    rows: [
      ['Stay #1042 · Room 204', '₦92,000', 'Bank transfer', 'Matched'], ['Stay #1046 · Room 108', '₦58,000', 'Card', 'Matched'],
      ['Stay #1047 · Room 301', '₦104,000', 'Bank transfer', 'Review'], ['Stay #1050 · Room 113', '₦85,000', 'Payment link', 'Pending'],
    ],
  },
  management: {
    title: 'Property overview',
    description: 'Today’s guest activity and team priorities',
    metrics: [['Rooms occupied', '78%'], ['Room revenue today', '₦2.18m'], ['Arrivals expected', '14']],
    table: 'Department overview',
    columns: ['Department', 'Today’s focus', 'Open', 'Status'],
    rows: [
      ['Front desk', 'Guest arrivals', '14', 'On track'], ['Housekeeping', 'Rooms to check', '6', 'In progress'],
      ['Kitchen', 'Stock items to reorder', '6', 'Review'], ['Finance', 'Unmatched payments', '3', 'Review'],
    ],
  },
};

function hotelDashboard(screen) {
  const { title, description, metrics, table, columns, rows } = hotelDashboards[screen];
  const menu = [['management', 'Overview'], ['front-desk', 'Front desk'], ['housekeeping', 'Housekeeping'], ['kitchen', 'Kitchen'], ['finance', 'Finance']];
  return `<div class="desk hotel-dashboard">
    <aside><strong>Hotel operations</strong>${menu.map(([id, label]) => id === screen ? `<b>${label}</b>` : `<span>${label}</span>`).join('')}</aside>
    <div class="desk-main">
      <div class="dashboard-heading"><div><small>${description}</small><h1>${title}</h1></div><span>Today</span></div>
      <div class="metrics">${metrics.map(([label, value]) => `<div>${label}<strong>${value}</strong></div>`).join('')}</div>
      <div class="dashboard-table"><h2>${table}</h2><table>
        <thead><tr>${columns.map(column => `<th scope="col">${column}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(([label, value, detail, status]) => `<tr><td>${label}</td><td>${value}</td><td>${detail}</td><td><b>${status}</b></td></tr>`).join('')}</tbody>
      </table></div>
    </div>
  </div>`;
}

function frame(project, photo, screen) {
  const [ink, surface, accent] = palettes[project.group];
  const [action, staff, connections] = screens[project.id].map(escapeHtml);
  const title = escapeHtml(project.title);
  const summary = escapeHtml(project.summary);

  const website = `
    <div class="web-nav"><strong>${title}</strong><span>Overview</span><span>Contact</span><b>${action}</b></div>
    <div class="web-body">
      <div class="web-copy"><small>Welcome</small><h1>${title}</h1><p>${summary}</p><b>${action}</b></div>
      <img class="web-photo" src="${photo}" alt="">
    </div>`;
  const workspace = `
    <div class="desk">
      <aside><strong>${title}</strong><b>Overview</b><span>Activity</span><span>Reports</span><span>Settings</span></aside>
      <div class="desk-main"><small>Staff workspace</small><h1>${staff}</h1>
        <div class="metrics"><div>Open<strong>12</strong></div><div>In review<strong>4</strong></div><div>Completed<strong>18</strong></div></div>
        <div class="records"><strong>Recent activity</strong>
          <div><span>New request</span><span>Today</span><b>Open</b></div>
          <div><span>Record update</span><span>Yesterday</span><b>In review</b></div>
          <div><span>Weekly follow-up</span><span>Monday</span><b>Complete</b></div>
        </div>
      </div>
    </div>`;
  const workflow = `
    <div class="flow"><small>Connected tools</small><h1>${connections}</h1>
      <p>${escapeHtml(project.connections)}</p>
      <div class="flow-steps">
        <div><span>01</span><strong>Website or portal</strong><p>Capture the request</p></div>
        <div><span>02</span><strong>Staff workspace</strong><p>Send it to the right team</p></div>
        <div><span>03</span><strong>Activity record</strong><p>Save the update</p></div>
      </div>
      <div class="flow-note">Workflow preview <span>Sample data</span></div>
    </div>`;
  const content = { website, workspace, connections: workflow }[screen] ?? hotelDashboard(screen);
  return `<!doctype html><html lang="en"><head><style>
    * {box-sizing:border-box} body {margin:0;padding:32px;font:15px Arial,sans-serif;color:${ink};background:${surface}}
    h1,p {margin:0} small {display:block;font-size:12px;letter-spacing:.11em;text-transform:uppercase;font-weight:bold}
    .frame {height:496px;background:#fff;border-radius:15px;overflow:hidden;box-shadow:0 12px 30px #1727272b;border:1px solid #182f2824}
    .chrome {height:39px;display:flex;align-items:center;gap:7px;padding:0 18px;border-bottom:1px solid #182f2820;background:#f7f8f7;font-size:11px;color:#52605a}
    .chrome i {width:7px;height:7px;border-radius:50%;background:#aebcb4}.chrome span{margin-left:8px}
    .web-nav {height:65px;display:flex;align-items:center;gap:22px;padding:0 28px}.web-nav strong{margin-right:auto}
    .web-nav b,.web-copy b {display:inline-block;background:${accent};color:${ink};border-radius:6px;padding:11px 14px;font-size:13px}
    .web-body {display:grid;grid-template-columns:1fr 1fr;align-items:stretch;margin:0 22px;height:361px;background:${ink};color:#fff;border-radius:9px;overflow:hidden}
    .web-copy {align-self:center;padding:24px 28px}.web-copy h1{font:48px/1.02 Georgia,serif;margin-block:13px}
    .web-copy p {font-size:16px;line-height:1.5;margin-bottom:19px}.web-photo{width:100%;height:100%;object-fit:cover}
    .desk {display:grid;grid-template-columns:178px 1fr;height:456px}.desk aside{display:flex;flex-direction:column;gap:16px;padding:24px 18px;background:${ink};color:white}
    .desk aside strong {font-size:18px;margin-bottom:14px}.desk aside b{background:#ffffff23;padding:10px;border-radius:5px}
    .desk-main {padding:24px 28px;background:#f8faf9}.desk-main h1,.flow h1{font-size:36px;line-height:1.12;margin:8px 0 16px}
    .metrics {display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.metrics div,.records{border:1px solid #182f2826;padding:13px;background:#fff;border-radius:8px}
    .metrics strong{display:block;font-size:27px;margin-top:4px}.records{margin-top:14px}
    .records>div{display:grid;grid-template-columns:1fr 105px 90px;align-items:center;padding:8px 0;border-top:1px solid #182f2820;margin-top:5px}
    .records b{justify-self:start;background:${surface};border-radius:12px;padding:3px 8px;font-size:12px}
    .hotel-dashboard aside span {padding:0 10px}.hotel-dashboard aside strong{margin-bottom:8px}.hotel-dashboard aside{gap:14px}
    .dashboard-heading{display:flex;justify-content:space-between;align-items:start}.dashboard-heading small{color:#50635a}
    .dashboard-heading>span{background:${surface};padding:7px 11px;border-radius:6px;font-weight:bold;font-size:12px}
    .dashboard-table{margin-top:17px;padding:14px 16px 7px;background:#fff;border:1px solid #182f2826;border-radius:8px}
    .dashboard-table h2{margin:0 0 9px;font-size:17px}.dashboard-table table{width:100%;border-collapse:collapse;text-align:left;font-size:13px}
    .dashboard-table :is(th,td){padding:9px 5px;border-top:1px solid #182f2820}.dashboard-table th{font-size:12px;color:#50635a}
    .dashboard-table b{background:${surface};border-radius:12px;padding:4px 7px;white-space:nowrap;font-size:11px}
    .flow {padding:30px 33px}.flow>p{max-width:560px;font-size:17px;line-height:1.5}
    .flow-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:32px}
    .flow-steps>div{padding:17px;border:1px solid #182f2826;border-radius:9px;background:${surface}}
    .flow-steps>div span{display:inline-block;margin-bottom:12px;padding:5px 8px;background:${accent};border-radius:6px}
    .flow-steps strong{display:block;margin-bottom:7px;font-size:17px}.flow-note{display:flex;justify-content:space-between;margin-top:24px;padding:14px 0;border-top:1px solid #182f2826}
  </style></head><body><div class="frame"><div class="chrome"><i></i><i></i><i></i><span>EVOLVELABX / Design concept</span></div>${content}</div></body></html>`;
}

const browser = await chromium.launch({ channel: process.env.PROJECT_PREVIEW_BROWSER || 'chrome' });
try {
  const source = await browser.newPage();
  const preview = await browser.newPage({ viewport: { width, height } });
  const selected = moduleOnly ? projects.filter(project => project.id === (departmentsOnly ? 'hotel' : 'school')) : projects;
  let written = 0;
  for (const project of selected) {
    let photo = '';
    if (!moduleOnly) {
      await source.goto(new URL(project.path, site).href, { waitUntil: 'domcontentloaded' });
      const image = await source.locator('.project-hero-photo').evaluate(img => img.currentSrc || img.src);
      const result = await source.request.get(image);
      if (!result.ok()) throw new Error(`Missing project photo at ${project.path}`);
      photo = `data:image/webp;base64,${(await result.body()).toString('base64')}`;
    }
    const folder = resolve(output, project.id);
    await mkdir(folder, { recursive: true });
    const projectScreens = moduleOnly ? [] : [...baseScreens];
    if (project.id === 'hotel') projectScreens.push(...hotelDepartmentPreviews.map(({ id }) => id));
    if (project.id === 'school') projectScreens.push(...schoolProjectPreviews.map(({ id }) => id));
    for (const screen of projectScreens) {
      const schoolModule = project.id === 'school' && !baseScreens.includes(screen);
      await preview.setContent(schoolModule ? schoolPreviewScreen(screen) : frame(project, photo, screen), { waitUntil: 'load' });
      const screenshot = await preview.screenshot();
      await sharp(screenshot).webp({ quality: 82 }).toFile(resolve(folder, `${screen}.webp`));
      written++;
    }
  }
  console.log(`Wrote ${written} project previews.`);
} finally {
  await browser.close();
}
