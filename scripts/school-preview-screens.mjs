import { escapeHtml } from '../shared/metadata.mjs';

const screens = {
  'parent-portal': {
    color: '#225c45', tint: '#e2f3e8', area: 'Parent portal', context: 'Second term · JSS 2 Blue',
    title: 'Amara’s term results', action: 'Download report card',
    metrics: [['Overall average', '85%'], ['Days present', '48 of 50'], ['Fee balance', '₦0']],
    table: 'Published results', columns: ['Subject', 'Score', 'Teacher comment'],
    rows: [
      ['Mathematics', '86 / 100', 'Strong improvement in algebra'],
      ['English', '79 / 100', 'Clear written work'],
      ['Basic Science', '91 / 100', 'Excellent practical work'],
    ],
  },
  results: {
    color: '#573c86', tint: '#f0e8fa', area: 'Teacher workspace', context: 'JSS 2 Blue · Second term',
    title: 'Import and review results', action: 'Upload scores',
    menu: ['Results uploads', 'Class register', 'Published results'],
    metrics: [['Rows in file', '34'], ['Ready to import', '32'], ['Rows to check', '2']],
    table: 'JSS2-Blue-Maths.csv', columns: ['Student', 'Subject', 'Score', 'Review'],
    rows: [
      ['Amara Eze', 'Mathematics', '86 / 100', 'Ready'],
      ['Kelechi Obi', 'Mathematics', '—', 'Missing score'],
      ['Oyinda Cole', 'Mathematics', '84 / 100', 'Duplicate row'],
    ],
    statuses: true,
  },
  bursary: {
    color: '#795014', tint: '#fbefd7', area: 'Bursary workspace', context: 'Fees · Second term',
    title: 'Fees and receipts', action: 'Record payment',
    menu: ['Fees and receipts', 'Payment review', 'Fee statements'],
    metrics: [['Fees billed', '₦2,400,000'], ['Fees collected', '₦1,880,000'], ['Outstanding', '₦520,000']],
    table: 'Student fee accounts', columns: ['Student', 'Term fee', 'Balance', 'Status'],
    rows: [
      ['Amara Eze', '₦120,000', '₦0', 'Paid'],
      ['Chidi Eze', '₦90,000', '₦30,000', 'Part paid'],
      ['Kelechi Obi', '₦120,000', '₦120,000', 'Unpaid'],
    ],
    statuses: true,
  },
  'school-inventory': {
    color: '#883e26', tint: '#f9e8df', area: 'Stores workspace', context: 'Main campus · School stores',
    title: 'Stock and supplies', action: 'Log stock movement',
    menu: ['Stock and supplies', 'Stock movements', 'Reorder list'],
    metrics: [['Items tracked', '128'], ['Items below minimum', '6'], ['Items issued today', '14']],
    table: 'Stock to review', columns: ['Item', 'Location', 'On hand', 'Status'],
    rows: [
      ['JSS 2 maths workbook', 'Bookshop', '48', 'In stock'],
      ['Sports polo · size M', 'Uniform store', '9', 'Reorder'],
      ['Safety goggles', 'Science lab', '28', 'In stock'],
    ],
    statuses: true,
  },
  attendance: {
    color: '#285981', tint: '#e5f0fb', area: 'Teacher workspace', context: 'JSS 2 Blue · Morning register',
    title: 'Class attendance', action: 'Save register',
    menu: ['Class register', 'Absence history', 'Parent notices'],
    metrics: [['Present on time', '29'], ['Absent', '3'], ['Arrived late', '2']],
    table: 'Today’s register', columns: ['Student', 'Check-in', 'Status'],
    rows: [
      ['Amara Eze', '07:42', 'Present'],
      ['Oyinda Cole', '08:15', 'Late'],
      ['Kelechi Obi', '—', 'Absent'],
    ],
    statuses: true,
  },
  admissions: {
    color: '#803f66', tint: '#f7e8f0', area: 'Admissions workspace', context: 'New intake · 2026/27 session',
    title: 'Applications', action: 'Review applications',
    menu: ['Applications', 'Document review', 'Offers'],
    metrics: [['New applications', '28'], ['Missing documents', '6'], ['Offers sent', '12']],
    table: 'Application review', columns: ['Applicant', 'Entry class', 'Documents', 'Status'],
    rows: [
      ['Ada Okafor', 'JSS 1', '3 of 3 uploaded', 'Ready'],
      ['Tomi Bello', 'JSS 1', '2 of 3 uploaded', 'Needs documents'],
      ['Favour Danjuma', 'SS 1', '3 of 3 uploaded', 'Offered'],
    ],
    statuses: true,
  },
};

const positive = new Set(['Ready', 'Paid', 'In stock', 'Present', 'Offered']);

function tableCell(text, status) {
  const label = escapeHtml(text);
  return status ? `<td><span class="status ${positive.has(text) ? 'positive' : 'pending'}">${label}</span></td>` : `<td>${label}</td>`;
}

export function schoolPreviewScreen(id) {
  const screen = screens[id];
  const parent = id === 'parent-portal';
  const title = escapeHtml(screen.title);
  const sidebar = parent ? `
    <p class="menu-label">Your children</p>
    <div class="child selected"><span>AE</span><div><strong>Amara Eze</strong><small>JSS 2 Blue</small></div></div>
    <div class="child"><span>CE</span><div><strong>Chidi Eze</strong><small>Primary 5</small></div></div>
    <p class="menu-label">Family account</p>
    <div class="menu-item">Fee statements</div><div class="menu-item">School notices</div>` :
    screen.menu.map((label, index) =>
      `<div class="menu-item${index === 0 ? ' selected' : ''}">${escapeHtml(label)}</div>`).join('');

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>
  *{box-sizing:border-box}
  body{margin:0;padding:20px;font:15px -apple-system,BlinkMacSystemFont,Arial,sans-serif;color:#182e2a;background:${screen.tint}}
  h1,h2,p{margin:0}
  .shell{overflow:hidden;background:#fcfdfc;border:1px solid #182e2a25;border-radius:18px;box-shadow:0 12px 28px #182e2a20}
  header{height:54px;display:flex;align-items:center;gap:10px;padding:0 20px;border-bottom:1px solid #e1e9e3;background:#fff}
  header strong{font-size:16px}
  .brand-mark{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:${screen.color};color:#fff;font-size:17px;font-weight:800}
  .sample{margin-left:auto;color:#52645d;font-size:12px;font-weight:650}
  .layout{height:464px;display:grid;grid-template-columns:178px 1fr}
  aside{padding:22px 13px;border-right:1px solid #e1e9e3;background:#f6f9f6}
  .menu-label{padding-inline:8px;margin:0 0 8px;font-size:12px;font-weight:700;color:#4f6259}
  .child+.menu-label{margin-top:19px}
  .menu-item,.child{padding:11px 8px;border-radius:9px;font-size:14px;font-weight:600}
  .selected{background:${screen.tint};color:${screen.color};font-weight:750}
  .child{display:flex;gap:7px;align-items:center}
  .child>span{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#e2eae4;font-size:11px}
  .child strong,.child small{display:block}
  .child small{margin-top:2px;font-size:11px;color:#54665d}
  main{padding:23px 22px;background:#fff}
  .heading{display:flex;align-items:end;justify-content:space-between;gap:12px;margin-bottom:17px}
  .context{font-size:13px;font-weight:650;color:${screen.color}}
  h1{margin-top:4px;font-size:32px;letter-spacing:-.035em;line-height:1.15}
  .action{white-space:nowrap;padding:10px 11px;border-radius:8px;background:${screen.color};color:#fff;font-size:12px;font-weight:700}
  .metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-bottom:18px}
  .metric{display:grid;gap:5px;padding:11px 12px;border-radius:9px;background:${screen.tint};color:${screen.color};font-size:12px;font-weight:650}
  .metric strong{font-size:25px;letter-spacing:-.04em}
  .table{overflow:hidden;border:1px solid #dbe6df;border-radius:10px}
  h2{padding:11px 12px;font-size:16px}
  table{width:100%;border-collapse:collapse;text-align:left;font-size:13px}
  th,td{padding:12px 11px;border-top:1px solid #e5ece7}
  th{background:#f6f9f6;color:#435950;font-size:12px}
  td:first-child{font-weight:680}
  .status{display:inline-block;padding:3px 7px;border-radius:5px;white-space:nowrap;font-size:11px;font-weight:700}
  .positive{background:#e3f2e8;color:#285439}.pending{background:#faedcf;color:#735113}
</style></head><body>
<div class="shell"><header><span class="brand-mark">E</span><strong>${screen.area}</strong><span class="sample">Sample data</span></header>
  <div class="layout"><aside>${sidebar}</aside><main>
    <div class="heading"><div><p class="context">${screen.context}</p><h1>${title}</h1></div><span class="action">${screen.action}</span></div>
    <div class="metrics">${screen.metrics.map(([label, value]) => `<div class="metric">${label}<strong>${value}</strong></div>`).join('')}</div>
    <div class="table"><h2>${screen.table}</h2><table>
      <thead><tr>${screen.columns.map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead>
      <tbody>${screen.rows.map(row => `<tr>${row.map((text, index) => tableCell(text, screen.statuses && index === row.length - 1)).join('')}</tr>`).join('')}</tbody>
    </table></div>
  </main></div>
</div></body></html>`;
}
