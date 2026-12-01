import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const routes = ['/', '/services', '/services/consulting', '/solutions', '/software-solutions', '/solutions/hospitality', '/about', '/privacy', '/admin'];
test.beforeEach(async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('evx-analytics','declined'));
});
for(const width of [320,360,390,430,768,1024,1440]) {
  test(`public layouts reflow at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});
    const failures=[];
    page.on('pageerror',error=>failures.push(error.message));
    for(const route of routes) {
      await page.goto(route);
      await expect(page.locator('h1:visible')).toHaveCount(1);
      await page.evaluate(()=>document.fonts.ready);
      const overflow=await page.evaluate(()=>({document:document.documentElement.scrollWidth,viewport:innerWidth}));
      expect(overflow.document,`${route} horizontal overflow`).toBeLessThanOrEqual(overflow.viewport+1);
      const clipped=await page.locator('h1:visible,h2:visible,h3:visible').evaluateAll(headings=>headings.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.textContent));
      expect(clipped,`${route} clipped headings`).toEqual([]);
      let previous=0;
      for(const level of await page.locator('main h1:visible,main h2:visible,main h3:visible,main h4:visible').evaluateAll(items=>items.map(el=>Number(el.tagName.slice(1))))) {
        expect(level,`${route} skipped heading level`).toBeLessThanOrEqual(previous+1);previous=level;
      }
    }
    expect(failures).toEqual([]);
  });
}
test('the semantic type scale is stable on phone and desktop',async({page})=>{
  for(const [width,hero,section] of [[390,36,28],[1440,64,40]]) {
    await page.setViewportSize({width,height:900});await page.goto('/');
    expect(await page.locator('h1').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBe(hero);
    expect(await page.locator('.home-services h2').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBe(section);
    expect(await page.locator('.hero-copy>p').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBe(width<900?17:19);
    await page.evaluate(()=>document.fonts.ready);
    expect(await page.evaluate(()=>[...document.fonts].some(face=>face.family.includes('Manrope')&&face.status==='loaded'))).toBe(true);
  }
});
test('the right-side mobile drawer traps focus, closes with Escape and restores focus',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/');
  const toggle=page.getByRole('button',{name:'Open menu',exact:true});await toggle.click();
  const nav=page.getByRole('navigation',{name:'Main navigation'});
  await expect.poll(async()=>{ const {x, width} = await nav.boundingBox(); return Math.round(x + width); }).toBe(390);
  const panel=await nav.boundingBox();
  expect(panel.y).toBe(0);
  expect(panel.height).toBe(844);
  expect(panel.width).toBeLessThan(390);
  await expect(nav.getByRole('link',{name:'Home',exact:true})).toHaveCount(0);
  await expect(nav.getByRole('button',{name:'Apps',exact:true})).toBeFocused();
  await page.keyboard.press('Shift+Tab');await expect(page.getByRole('button',{name:'Close menu',exact:true})).toBeFocused();
  await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Open menu',exact:true})).toBeFocused();
  await expect(nav).toBeHidden();
  await page.getByRole('button',{name:'Open menu',exact:true}).click();
  await nav.getByRole('link',{name:'Evolvelabx home',exact:true}).click();await expect(nav).toBeHidden();
  await toggle.click();
  await page.mouse.click(5, 500);
  await expect(nav).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.click();
  await nav.getByRole('button',{name:'Programs',exact:true}).click();
  await nav.getByRole('link',{name:'All programs',exact:true}).click();await expect(page).toHaveURL(/\/services$/);await expect(nav).toBeHidden();
});
test('the home consultation remains keyboard usable on a phone',async({page})=>{
  await page.setViewportSize({width:320,height:780});await page.goto('/');
  await page.getByRole('button',{name:'Book a Consultation',exact:true}).first().click();
  const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
  const input=dialog.getByLabel('Full name',{exact:true});await expect(input).toBeVisible();
  expect(await input.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  await dialog.getByRole('button',{name:'Send your request'}).click();
  expect(await input.evaluate(el=>el.validity.valid)).toBe(false);
  await page.keyboard.press('Escape');await expect(dialog).toBeHidden();
});
test('200% text and 400%-equivalent reflow retain content and controls',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/');
  await page.addStyleTag({content:'html { font-size:200% !important; }'});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await expect(page.getByRole('button',{name:'Book a Consultation'}).first()).toBeVisible();
  await page.setViewportSize({width:320,height:900});
  for(const route of ['/','/services','/about']) {await page.goto(route);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);}
});
test('reduced motion keeps all content visible',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  await page.locator('.home-services').scrollIntoViewIfNeeded();
  expect(await page.locator('.capability-card').first().evaluate(el=>getComputedStyle(el).opacity)).toBe('1');
});

test('the mobile industry carousel fits its cards and supports keyboard arrows', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 430]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const solutions = page.locator('.home-solutions');
    await expect(solutions.locator('a[href="/solutions/hospitality"]')).toHaveCount(0);
    const tiles = solutions.locator('.industry-tile');
    await expect(tiles).toHaveCount(4);
    const firstCard = await tiles.first().boundingBox();
    expect(firstCard.width).toBeLessThanOrEqual(Math.min(width * 0.72, 288));
    expect(firstCard.height).toBeLessThan(280);
    const intersections = await tiles.evaluateAll(cards => cards.map(card => {
      const title = card.querySelector('h3');
      const arrow = card.querySelector('.tile-arrow').getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(title);
      return {
        title: title.textContent,
        overlap: [...range.getClientRects()].some(text => text.left < arrow.right && text.right > arrow.left && text.top < arrow.bottom && text.bottom > arrow.top),
      };
    }));
    for (const item of intersections) expect(item.overlap, `${width}px ${item.title}`).toBe(false);
    const carousel = solutions.getByRole('group', { name: 'Industry software' });
    await carousel.focus();
    await carousel.press('ArrowRight');
    await expect(tiles.nth(1)).toBeInViewport({ ratio: 0.8 });
    await carousel.press('ArrowRight');
    await expect(tiles.nth(2)).toBeInViewport({ ratio: 0.8 });
    await expect(carousel.getByRole('button')).toHaveCount(0);
  }
});
test('the industry carousel runs edge to edge, loops and can be paused', async ({ page }) => {
  await page.setViewportSize({ width: 1006, height: 1000 });
  await page.clock.install();
  await page.goto('/');
  const carousel = page.getByRole('group', { name: 'Industry software' });
  const viewport = carousel.locator('.service-carousel-viewport');
  await viewport.scrollIntoViewIfNeeded();
  expect(await viewport.evaluate(el => [el.getBoundingClientRect().left, el.getBoundingClientRect().right])).toEqual([0, 1006]);

  const leadingTitle = () => carousel.locator('.industry-tile').evaluateAll(cards =>
    cards.find(card => Math.abs(card.getBoundingClientRect().left) < 3)?.querySelector('h3').textContent);
  await expect(carousel.getByRole('button', { name: 'Previous slide' })).toHaveCount(0);
  await expect(carousel.getByRole('button', { name: 'Next slide' })).toHaveCount(0);
  const pause = carousel.getByRole('button', { name: 'Pause automatic scrolling' });
  await expect(pause).toHaveCSS('clip-path', 'inset(50%)');
  await viewport.hover();
  await expect.poll(leadingTitle).toBe('Shops and online stores');
  for (const title of ['Companies', 'Nonprofits', 'Schools and colleges', 'Shops and online stores']) {
    await page.clock.runFor(4300);
    await expect.poll(leadingTitle).toBe(title);
  }

  await pause.focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(pause).toHaveCSS('clip-path', 'none');
  await pause.press('Enter');
  await page.mouse.move(0, 0);
  await carousel.getByRole('button', { name: 'Play automatic scrolling' }).blur();
  await page.clock.runFor(4500);
  await expect.poll(leadingTitle).toBe('Shops and online stores');
});

test('capture representative desktop and mobile views',async({page})=>{
  await mkdir('test-results/design-system',{recursive:true});
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [390,1440]) {
    await page.setViewportSize({width,height:900});
    for(const [name,route] of [['home','/'],['services','/services'],['service-detail','/services/consulting'],['solutions','/solutions'],['about','/about']]) {
      await page.goto(route);await page.evaluate(()=>document.fonts.ready);
      for(const img of await page.locator('img:visible').all()) {await img.scrollIntoViewIfNeeded();await expect(img).toHaveJSProperty('complete',true);expect(await img.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);}
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:`test-results/design-system/${name}-${width}.png`,fullPage:true});
      if(name==='home')await page.screenshot({path:`test-results/design-system/home-${width}-viewport.png`});
    }
  }
});

test('text, action and input colours meet the contrast contracts',async({page})=>{
 for(const route of ['/','/about']) {
  await page.goto(route);
  const checks=await page.evaluate(()=>{
    const rgb=value=>value.match(/[\d.]+/g).slice(0,3).map(Number);
    const luminance=values=>values.map(value=>{const channel=value/255;return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4;}).reduce((sum,value,index)=>sum+value*[.2126,.7152,.0722][index],0);
    const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
    const background=el=>{for(let node=el;node;node=node.parentElement){const value=getComputedStyle(node).backgroundColor;if(value!=='rgba(0, 0, 0, 0)'&&value!=='transparent')return rgb(value);}return[255,255,255];};
    const checks=[...document.querySelectorAll('.hero h1,.hero-copy>p,.eyebrow,.capability-card p,.capability-link,.primary,.field')].map(el=>({text:el.textContent.slice(0,40),ratio:ratio(rgb(getComputedStyle(el).color),background(el)),minimum:4.5}));
    for(const el of document.querySelectorAll('.field input,.field select,.field textarea'))checks.push({text:'Input boundary',ratio:ratio(rgb(getComputedStyle(el).borderColor),background(el)),minimum:3});
    return checks;
  });
  for(const check of checks)expect(check.ratio,check.text).toBeGreaterThanOrEqual(check.minimum);
 }
});

test('homepage sections link to training, programs and About and offer a keyboard-friendly FAQ', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.route('**/api/content', route => route.fulfill({ json: ['training', 'program'].map(kind => ({
    kind, slug: `${kind}-example`, title: `${kind} example`, activity_date: '2099-05-01', status: 'published', summary: '', body: '',
  })) }));
  await page.goto('/');
  const destinations = [
    ['Training for your team', 'Explore team training', '/solutions'],
    ['Programs & projects', 'Explore our programs', '/services'],
    ['About Evolvelabx', 'Get in touch', '/about'],
  ];
  for (const [section, action, path] of destinations) {
    await page.getByRole('region', { name: section, exact: true }).getByRole('link', { name: action }).click();
    await expect(page).toHaveURL(path);
    await page.goBack();
  }
  const faq = page.getByRole('region', { name: 'Frequently asked questions' });
  const first = faq.locator('details').first();
  const second = faq.locator('details').nth(1);
  await expect(first.locator('p')).toBeHidden();
  await first.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(first.locator('p')).toBeVisible();
  await second.locator('summary').click();
  await expect(second.locator('p')).toBeVisible();
  await expect(first.locator('p')).toBeHidden();
});

test('the separate home schedules refresh and match their dedicated pages', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 430, height: 932 });
  const activity = (kind, slug, title, activity_date) => ({
    kind, slug, title, activity_date, status: 'published', summary: 'A short overview.', body: 'Full activity details.',
  });
  const upcoming = activity('training', 'ai-training', 'AI training session', '2099-05-01');
  const previous = activity('training', 'systems-training', 'Systems training session', '2020-05-01');
  const program = activity('program', 'hotel-report-release', 'Hotel report release', '2099-05-02');
  let entries = [];

  await page.route('**/api/content', route => route.fulfill({ json: entries }));
  await page.goto('/');
  const training = page.getByRole('region', { name: 'Training for your team' });
  const programs = page.getByRole('region', { name: 'Programs & projects' });
  await expect(training).toHaveCount(0);
  await expect(programs).toHaveCount(0);
  entries = [previous, program];
  await page.clock.fastForward(30_000);
  await expect(training.getByRole('heading', { name: 'Previous', exact: true })).toBeVisible();
  await expect(training.getByRole('heading', { name: 'Upcoming', exact: true })).toHaveCount(0);
  await expect(training.getByText(previous.title)).toBeVisible();
  await expect(programs.getByText(program.title)).toBeVisible();
  await expect(programs.getByText(previous.title)).toHaveCount(0);
  await expect(training.getByText(program.title)).toHaveCount(0);

  entries = [upcoming, program];
  await page.clock.fastForward(30_000);
  await expect(training.getByText(upcoming.title)).toBeVisible();
  await expect(training.getByText(previous.title)).toHaveCount(0);
  await expect(training.getByRole('heading', { name: 'Previous', exact: true })).toHaveCount(0);

  await training.getByRole('link', { name: 'Explore team training' }).click();
  const schedule = page.getByRole('region', { name: 'Training schedule' });
  await expect(schedule.getByText(upcoming.title)).toBeVisible();
  await schedule.getByText('View details', { exact: true }).click();
  await expect(schedule.getByText(upcoming.body)).toBeVisible();

  await page.goBack();
  await programs.getByRole('link', { name: 'Explore our programs' }).click();
  await expect(page.getByRole('region', { name: 'Program updates' }).getByText(program.title)).toBeVisible();
});

test('mobile Apps and Programs dropdowns reach their sections and Blog opens articles', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.goto('/services');
  const toggle = page.getByRole('button', { name: 'Open menu' });
  const drawer = page.getByRole('navigation', { name: 'Main navigation' });
  const apps = drawer.getByRole('button', { name: 'Apps', exact: true });
  const programs = drawer.getByRole('button', { name: 'Programs', exact: true });

  await toggle.click();
  await expect(apps).toHaveAttribute('aria-expanded', 'false');
  await expect(drawer.getByRole('link', { name: 'Hotels', exact: true })).toBeHidden();
  await apps.click();
  for (const label of ['Hotels', 'Schools', 'Organizations', 'Supermarkets', 'Banking', 'Crypto & investment', 'Inventory', 'Custom solutions']) {
    await expect(drawer.getByRole('link', { name: label, exact: true })).toBeVisible();
  }

  await programs.click();
  await expect(apps).toHaveAttribute('aria-expanded', 'false');
  await drawer.getByRole('link', { name: 'Applied AI Lab', exact: true }).click();
  await expect(page).toHaveURL('/services#applied-ai-lab');
  await expect(page.locator('#applied-ai-lab')).toBeFocused();
  await expect(drawer).toBeHidden();

  await toggle.click();
  await apps.click();
  await drawer.getByRole('link', { name: 'Schools', exact: true }).click();
  await expect(page).toHaveURL('/apps#school');
  await expect(page.locator('#school')).toBeFocused();
  await expect(page.getByRole('heading', { name: 'School management' })).toBeInViewport();

  await toggle.click();
  await drawer.getByRole('link', { name: 'Blog', exact: true }).click();
  await expect(page).toHaveURL('/blog');
  await expect(page.getByRole('heading', { name: 'Blog', exact: true })).toBeVisible();
  const firstPost = page.getByRole('article').first();
  await firstPost.getByText('Read article', { exact: true }).click();
  await expect(page).toHaveURL(/\/blog\/[^/]+$/);
  await expect(page.getByRole('heading', { name: 'Start with one task visitors need to finish' })).toBeVisible();
});
