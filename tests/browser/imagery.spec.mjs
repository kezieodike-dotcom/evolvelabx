import { test, expect } from '@playwright/test';
const routes = ['/services/consulting','/services/software','/services/automation','/services/websites','/services/training','/solutions/hospitality','/solutions/retail','/solutions/corporate','/solutions/nonprofits','/solutions/education'];
test('service and industry imagery loads without distortion on phones and desktop', async ({page}) => {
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

test('software engineering uses a video hero and one closing app enquiry', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/services/software');
  const hero = page.getByRole('region', { name: 'Software engineering', exact: true });
  const video = hero.locator('video');
  await expect(video).toHaveAttribute('src', '/media/software/software-engineering.mp4');
  await expect.poll(() => video.evaluate(media => media.currentTime)).toBeGreaterThan(0);
  await expect(video).toHaveJSProperty('loop', false);
  expect(await video.evaluate(media => media.duration)).toBeLessThanOrEqual(5);
  expect((await hero.boundingBox()).width).toBe(430);
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(0);
  await expect(page.getByRole('complementary', { name: 'Project information' })).toHaveCount(0);
  await expect(page.getByText('What does an engagement cost?', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Will our team receive training and support?', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'How we work together' })).toBeVisible();

  const cta = page.getByRole('region', { name: 'Let’s build an app for you.' });
  await expect(cta.getByRole('button')).toHaveCount(1);
  await cta.getByRole('button', { name: 'Start your app project' }).click();
  const enquiry = page.getByRole('dialog', { name: 'Tell us about your project.' });
  await expect(enquiry.getByLabel('Service of interest')).toHaveValue('software');
  await page.keyboard.press('Escape');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(video).toHaveCount(0);
  expect(await hero.locator('img').evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(0);
});
