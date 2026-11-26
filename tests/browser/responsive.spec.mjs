import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const routes = ['/', '/services', '/services/consulting', '/solutions', '/solutions/hospitality', '/work', '/work/connected-hospitality', '/insights', '/insights/start-with-the-workflow', '/about', '/contact', '/privacy', '/admin'];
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
test('mobile navigation traps focus, closes with Escape and restores focus',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/');
  const toggle=page.getByRole('button',{name:'Open menu',exact:true});await toggle.click();
  const nav=page.getByRole('navigation',{name:'Main navigation'});
  await expect(nav.getByRole('link',{name:'Home',exact:true})).toBeFocused();
  await page.keyboard.press('Shift+Tab');await expect(page.getByRole('button',{name:'Close menu',exact:true})).toBeFocused();
  await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'Open menu',exact:true})).toBeFocused();
  await expect(nav).toBeHidden();
  await page.getByRole('button',{name:'Open menu',exact:true}).click();
  await page.getByRole('link',{name:'Evolvelabx home',exact:true}).click();await expect(nav).toBeHidden();
  await page.getByRole('button',{name:'Open menu',exact:true}).click();
  await nav.getByRole('link',{name:'Services',exact:true}).click();await expect(page).toHaveURL(/\/services$/);await expect(nav).toBeHidden();
});
test('process tabs and consultation remain keyboard usable on a phone',async({page})=>{
  await page.setViewportSize({width:320,height:780});await page.goto('/');
  await page.getByRole('tab',{name:/Discover/}).focus();await page.keyboard.press('End');
  await expect(page.getByRole('tab',{name:/Improve/})).toHaveAttribute('aria-selected','true');
  await expect(page.getByRole('tabpanel')).toContainText('Keep moving forward.');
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
  for(const route of ['/','/services','/contact']) {await page.goto(route);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);}
});
test('reduced motion keeps all content visible',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');
  await page.locator('.home-services').scrollIntoViewIfNeeded();
  expect(await page.locator('.capability-card').first().evaluate(el=>getComputedStyle(el).opacity)).toBe('1');
  expect(await page.getByRole('tabpanel').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});

test('mobile image titles never overlap their action arrows',async({page})=>{
 for(const width of [320,390]) {
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'});
  for(const route of ['/','/solutions','/work','/insights']) {
   await page.goto(route);await page.evaluate(()=>document.fonts.ready);
   const intersections=await page.locator('.media-card,.hospitality-feature').evaluateAll(cards=>cards.map(card=>{
    const title=card.querySelector('.card-title,.hospitality-summary h3');const arrow=card.querySelector('.image-arrow,.capability-arrow');
    const range=document.createRange();range.selectNodeContents(title);const button=arrow.getBoundingClientRect();
    return {title:title.textContent,overlap:[...range.getClientRects()].some(text=>text.left<button.right&&text.right>button.left&&text.top<button.bottom&&text.bottom>button.top)};
   }));
   for(const item of intersections)expect(item.overlap,`${width}px ${item.title}`).toBe(false);
  }
 }
});
test('capture representative desktop and mobile views',async({page})=>{
  await mkdir('test-results/design-system',{recursive:true});
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [390,1440]) {
    await page.setViewportSize({width,height:900});
    for(const [name,route] of [['home','/'],['services','/services'],['service-detail','/services/consulting'],['solutions','/solutions'],['work','/work'],['insights','/insights'],['about','/about'],['contact','/contact']]) {
      await page.goto(route);await page.evaluate(()=>document.fonts.ready);
      for(const img of await page.locator('img').all()) {await img.scrollIntoViewIfNeeded();await expect(img).toHaveJSProperty('complete',true);expect(await img.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);}
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:`test-results/design-system/${name}-${width}.png`,fullPage:true});
      if(name==='home')await page.screenshot({path:`test-results/design-system/home-${width}-viewport.png`});
    }
  }
});

test('text, action and input colours meet the contrast contracts',async({page})=>{
 for(const route of ['/','/contact']) {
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
