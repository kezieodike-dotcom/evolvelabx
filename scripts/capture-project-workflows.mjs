import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { escapeHtml } from '../shared/metadata.mjs';
import { projectPlans } from '../shared/project-plans.mjs';
import { projects } from '../shared/projects.mjs';

const selected = process.argv[2] ? projects.filter(project => project.id === process.argv[2]) : projects;
if (!selected.length) throw new Error('Unknown project: ' + process.argv[2]);
const logo = (await readFile('public/brand/evolve-on-light.webp')).toString('base64');
const palettes = {
  customer: ['#e8f1e3', '#296346'],
  organization: ['#e5eff1', '#2c6473'],
  operations: ['#f4ebdd', '#835425'],
  finance: ['#eee9f6', '#5c4483'],
};

function dashboard(project, { title, context, columns, rows }) {
  const [tint, accent] = palettes[project.group];
  const renderRow = (row, heading = false) => '<tr>' + row.map((value, index) => {
    const copy = escapeHtml(value);
    if (heading) return '<th scope="col">' + copy + '</th>';
    if (index === 0) return '<th scope="row">' + copy + '</th>';
    if (index === row.length - 1) return '<td><span>' + copy + '</span></td>';
    return '<td>' + copy + '</td>';
  }).join('') + '</tr>';

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>
  * { box-sizing:border-box }
  body { margin:0; padding:24px; color:#17372b; background:${tint}; font:17px -apple-system, BlinkMacSystemFont, Arial, sans-serif }
  .shell { min-height:512px; background:white; border:1px solid #d7e3da; border-radius:18px; overflow:hidden; box-shadow:0 6px 18px #153c2c1c }
  header { min-height:65px; display:flex; align-items:center; justify-content:space-between; gap:16px; padding:0 24px; border-bottom:1px solid #e1ebe5 }
  header img { display:block; width:104px; height:auto }
  header span { padding:6px 10px; border-radius:20px; background:${tint}; color:${accent}; font-size:13px; font-weight:700 }
  main { padding:22px 24px 24px }
  p { margin:0; font-weight:700; font-size:14px; color:${accent} }
  h1 { margin:6px 0 20px; font-size:35px; line-height:1.12; letter-spacing:-.025em }
  .records { border:1px solid #dbe7de; border-radius:12px; overflow:hidden }
  table { width:100%; border-collapse:collapse; text-align:left; table-layout:fixed }
  th,td { padding:16px 12px; line-height:1.25; overflow-wrap:break-word }
  thead { background:#f3f7f4 }
  thead th { padding-block:11px; font-size:14px; color:#365445 }
  thead th:nth-child(3) { width:28% }
  thead th:last-child { width:23% }
  tbody tr { border-top:1px solid #e1ebe5 }
  td:last-child span { display:inline-block; padding:5px 8px; border-radius:7px; background:${tint}; color:${accent}; font-weight:700; font-size:14px }
</style></head><body>
<div class="shell"><header><img src="data:image/webp;base64,${logo}" alt="Evolve"><span>Sample data</span></header>
  <main><p>${escapeHtml(context)}</p><h1>${escapeHtml(title)}</h1>
    <div class="records"><table><thead>${renderRow(columns, true)}</thead><tbody>${rows.map(row => renderRow(row)).join('')}</tbody></table></div>
  </main>
</div></body></html>`;
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 560 } });
  for (const project of selected) {
    const folder = resolve('public/media/project-previews', project.id);
    await mkdir(folder, { recursive: true });
    await page.setContent(dashboard(project, projectPlans[project.id].screen), { waitUntil: 'load' });
    const fits = await page.locator('.shell').evaluate(element =>
      element.getBoundingClientRect().bottom <= window.innerHeight - 15 && element.scrollWidth === element.clientWidth);
    if (!fits) throw new Error('Workflow screen does not fit: ' + project.id);
    await sharp(await page.screenshot()).webp({ quality: 88 }).toFile(resolve(folder, 'workflow.webp'));
  }
  console.log(`Generated ${selected.length} workflow screens.`);
} finally {
  await browser.close();
}
