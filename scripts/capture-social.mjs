import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { appDetails } from '../shared/apps.mjs';
import { kidsCodingPath, trainingTracks } from '../shared/training.mjs';
import { programProfiles } from '../shared/programs.mjs';
import { blogPresentation } from '../shared/blog.mjs';
import { resourceImage } from '../shared/resources.mjs';
import { escapeHtml, socialCardPath, socialCardTitles } from '../shared/metadata.mjs';

const assets = 'src/assets/images/';
const studio = assets + 'tech-team-studio.webp';
const collaboration = assets + 'community-collaboration.webp';
const retail = 'public/media/blog/retail.jpg';
const software = assets + 'software-design.webp';
const training = 'public/media/blog/training.jpg';
const hospitality = 'public/media/blog/hotel.jpg';
const automation = 'public/media/blog/automation.jpg';
const projectPhoto = {
  hotel: hospitality, supermarket: retail, 'online-store': assets + 'industries/retail.webp',
  restaurant: assets + 'projects/restaurant.webp', events: assets + 'projects/events.webp',
  'beauty-wellness': assets + 'projects/salon.webp', school: assets + 'industries/education.webp',
  organization: assets + 'industries/corporate.webp', nonprofit: assets + 'industries/nonprofits.webp',
  clinics: assets + 'projects/clinic.webp', 'learning-platform': training,
  associations: assets + 'projects/events.webp', inventory: assets + 'projects/warehouse.webp',
  logistics: assets + 'projects/warehouse.webp', property: assets + 'projects/property.webp',
  'field-services': assets + 'projects/repairs.webp', manufacturing: assets + 'projects/warehouse.webp',
  'hospitality-groups': hospitality, banking: assets + 'projects/finance.webp',
  'crypto-investment': assets + 'projects/investment.webp', cooperatives: collaboration,
  insurance: assets + 'projects/finance.webp', 'invoice-payments': retail, custom: software,
};
const pagePhoto = {
  '/': collaboration, '/about': collaboration, '/impact': training, '/tech-team': studio,
  '/apps': assets + 'apps/custom.webp', '/projects': software, '/blog': studio,
  '/resources': software, '/services': assets + 'programs/startup.webp', '/solutions': training,
  '/company-profile.html': studio, '/software-solutions': 'public/media/software/industry-software.webp',
  '/services/consulting': collaboration, '/services/software': software, '/services/automation': automation,
  '/services/websites': retail, '/services/training': training, '/solutions/hospitality': hospitality,
  '/solutions/retail': retail, '/solutions/corporate': assets + 'industries/corporate.webp',
  '/solutions/nonprofits': assets + 'industries/nonprofits.webp', '/solutions/education': assets + 'industries/education.webp',
};
const collectionLabels = {
  apps: 'Mobile apps', projects: 'Industry solutions', blog: 'From the blog',
  resources: 'Resource library', services: 'Our capabilities', solutions: 'Industry expertise',
};
function artwork(route) {
  const [, collection, slug] = route.split('/');
  const label = slug && collectionLabels[collection];
  if (route === kidsCodingPath) return { label: 'Learning for children', photo: assets + 'industries/education.webp' };
  if (collection === 'training' && slug) {
    const track = trainingTracks.find(entry => entry.id === slug);
    return { label: 'Team training', photo: 'public' + track.image };
  }
  if (collection === 'programs' && slug) {
    const program = programProfiles.find(entry => entry.id === slug);
    return { label: program.type, photo: assets + `programs/${program.photo}.webp` };
  }
  if (collection === 'projects' && slug) {
    return { label, photo: projectPhoto[slug], inset: `public/media/project-previews/${slug}/website.webp` };
  }
  if (collection === 'apps' && slug) {
    const app = appDetails.find(entry => entry.id === slug);
    return { label: app?.category === 'custom' ? 'Custom apps' : label, photo: assets + `apps/${slug}.webp` };
  }
  if (collection === 'blog' && slug) return { label, photo: 'public' + blogPresentation(slug).photo };
  if (collection === 'resources' && slug) return { label, photo: 'public' + resourceImage(slug).src };
  return { label, photo: pagePhoto[route] };
}

const mediaTypes = { '.webp':'image/webp', '.jpg':'image/jpeg', '.png':'image/png', '.woff2':'font/woff2' };
async function dataUrl(file) {
  return `data:${mediaTypes[extname(file)]};base64,${(await readFile(file)).toString('base64')}`;
}

const font = await dataUrl('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2');
const darkLogo = await dataUrl('public/brand/evolve-on-light.webp');
const lightLogo = await dataUrl('public/brand/evolve-on-dark.webp');
const mark = await dataUrl('public/brand/evolve-icon.png');
const css = `
  @font-face { font-family:Manrope; src:url(${font}); font-weight:200 800; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:Manrope,sans-serif; }
  main { display:grid; grid-template-columns:610px 590px; width:1200px; height:630px; overflow:hidden;
    color:#fff; background:#103f31; --accent:#c7ff5b; }
  main.light { color:#143f30; background:#f2f6ec; --accent:#36774e; }
  section { display:flex; flex-direction:column; padding:54px 48px 56px 56px; min-width:0; }
  .logo { width:174px; height:auto; }
  .copy { margin-block:auto; padding-top:24px; }
  .label { margin:0 0 20px; color:var(--accent); font-size:22px; font-weight:750; }
  h1 { margin:0; font-size:62px; line-height:1.07; letter-spacing:-.049em; font-weight:780; text-wrap:balance; }
  .art { position:relative; margin:24px 24px 24px 0; overflow:hidden; border-radius:90px 24px 24px 24px; background:#c0ea8c; }
  .photo { width:100%; height:100%; object-fit:cover; }
  .inset { position:absolute; bottom:22px; right:22px; width:74%; border:4px solid white;
    box-shadow:0 8px 32px #10282355; border-radius:12px; }
  .identity { display:grid; place-items:center; background:repeating-radial-gradient(ellipse at 80% 0%,#cbf799 0 52px,#b5e984 54px 56px); }
  .identity img { width:190px; border-radius:42px; transform:rotate(-8deg); }
`;
const selected = new Set(process.argv.slice(2));
for (const route of selected) {
  if (!Object.hasOwn(socialCardTitles, route)) throw new Error('Unknown social card route: ' + route);
}
const output = resolve('public/social');
await mkdir(resolve(output,'cards'), { recursive:true });
const browser = await chromium.launch({ channel:process.env.PLAYWRIGHT_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined) });
const manifest = [];
try {
  const page = await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
  for (const [route,title] of Object.entries(socialCardTitles)) {
    const image = socialCardPath(route);
    manifest.push({route,title,image,width:1200,height:630});
    if (selected.size && !selected.has(route)) continue;
    const { label, photo, inset } = artwork(route);
    const light = /^\/(?:blog|resources|apps)(?:\/|$)/.test(route);
    const art = photo ? `<img class="photo" src="${await dataUrl(photo)}">` : `<img src="${mark}">`;
    const preview = inset ? `<img class="inset" src="${await dataUrl(inset)}">` : '';
    await page.setContent(`<style>${css}</style><main class="${light ? 'light' : ''}">
      <section><img class="logo" src="${light ? darkLogo : lightLogo}">
      <div class="copy">${label ? `<p class="label">${escapeHtml(label)}</p>` : ''}<h1>${escapeHtml(title)}</h1></div></section>
      <div class="art ${photo ? '' : 'identity'}">${art}${preview}</div></main>`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map(image => image.decode()));
      const heading = document.querySelector('h1');
      let size = 62;
      while (heading.offsetHeight > 320 && size > 42) heading.style.fontSize = --size + 'px';
      if (heading.scrollWidth > heading.clientWidth || heading.offsetHeight > 320) throw new Error('Title overflow: ' + heading.textContent);
    });
    await page.screenshot({ path:resolve('public' + image), type:'jpeg', quality:88 });
  }
} finally {
  await browser.close();
}
await writeFile(resolve(output,'manifest.json'), JSON.stringify(manifest,null,2) + '\n');
console.log(`Generated ${selected.size || manifest.length} social cards at 1200 × 630.`);
