import { test, expect } from '@playwright/test';
const routes = ['/services/consulting','/services/software','/services/automation','/services/websites','/services/training','/solutions/hospitality','/solutions/retail','/solutions/corporate','/solutions/nonprofits','/solutions/education','/about'];
test('service, industry and About imagery loads without distortion on phones and desktop', async ({page}) => {
  await page.addInitScript(()=>localStorage.setItem('evx-analytics','declined'));
  for(const width of [390,1440]) {
    await page.setViewportSize({width,height:900});
    for(const route of routes) {
      await page.goto(route);
      const image=page.locator('main figure img');
      await expect(image,`${route} contextual image`).toHaveCount(1);
      await image.scrollIntoViewIfNeeded();
      await expect.poll(()=>image.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
      const dimensions=await image.evaluate(el=>({declared:Number(el.getAttribute('width'))/Number(el.getAttribute('height')),actual:el.naturalWidth/el.naturalHeight,alt:el.alt,loading:el.loading}));
      expect(Math.abs(dimensions.declared-dimensions.actual),`${route} intrinsic proportions`).toBeLessThan(.02);
      expect(dimensions.alt.length).toBeGreaterThan(12);
      expect(dimensions.loading).toBe('lazy');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${route} overflow`).toBe(true);
    }
  }
});
