import { test, expect } from '@playwright/test';
import { projectGroups, projects } from '../../shared/projects.mjs';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
});

test('the home headline cycles industries without shifting the layout', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/');
  const hero = page.locator('.hero');
  const heading = hero.getByRole('heading', { name: 'Build a smarter business for your industry.' });
  const toggle = hero.getByRole('button', { name: 'Pause headline rotation' });
  const ending = heading.locator('.hero-heading-ending:visible');
  await expect(ending).toHaveText('for your hotel.');
  await page.evaluate(() => document.fonts.ready);
  const actionPosition = (await hero.getByRole('button', { name: 'Book a Consultation' }).boundingBox()).y;
  for (const industry of ['supermarket', 'school', 'bank', 'restaurant', 'company', 'hotel']) {
    await page.clock.fastForward(3000);
    await expect(ending).toHaveText(`for your ${industry}.`);
    expect((await hero.getByRole('button', { name: 'Book a Consultation' }).boundingBox()).y).toBe(actionPosition);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await toggle.click();
  await page.clock.fastForward(6000);
  await expect(ending).toHaveText('for your hotel.');
  await hero.getByRole('button', { name: 'Resume headline rotation' }).click();
  await page.clock.fastForward(3000);
  await expect(ending).toHaveText('for your supermarket.');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(ending).toHaveText('for your industry.');
  await page.clock.fastForward(6000);
  await expect(ending).toHaveText('for your industry.');
});

test('the home software feature opens the industry page and its prefilled consultation', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation.getByRole('link', { name: 'Home', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Our Work', exact: true })).toHaveCount(0);
  await expect(page.getByText('HOW WE WORK', { exact: true })).toHaveCount(0);
  await expect(page.getByText('One connected approach', { exact: true })).toHaveCount(0);
  const feature = page.getByRole('region', { name: 'Custom software for your industry' });
  expect(await feature.evaluate(el => el.nextElementSibling?.id)).toBe('capabilities');
  const cards = page.locator('#capabilities .capability-card');
  await expect(cards).toHaveCount(4);
  await expect(cards.locator('.capability-preview .capability-window')).toHaveCount(4);
  for (const label of ['Website health', 'Today’s bookings', 'Sort a new request', 'Practice with your tools']) {
    await expect(cards.locator('.capability-preview').getByText(label, { exact: true })).toBeVisible();
  }
  await expect(cards.getByRole('heading', { name: 'Integrate AI into your workflow' })).toBeVisible();
  await expect(page.locator('#capabilities a[href="/services/websites"]')).toHaveCount(0);
  await feature.getByRole('link', { name: 'Explore software solutions' }).click();
  await expect(page).toHaveURL('/software-solutions');
  await expect(navigation.getByRole('link', { name: 'Home', exact: true })).toBeVisible();
  const showcase = page.getByRole('region', { name: 'Projects we build' });
  await expect(showcase.getByRole('heading', { level: 2, name: 'Projects we build' })).toBeVisible();
  for (const { title } of projectGroups) {
    await expect(showcase.getByRole('heading', { level: 3, name: title })).toBeVisible();
  }
  await expect(showcase.getByRole('link')).toHaveCount(projects.length);
  expect(await showcase.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href')).sort()))
    .toEqual(projects.map(project => project.path).sort());
  await page.getByRole('button', { name: 'Discuss your software project' }).click();
  await expect(page.getByRole('dialog').getByLabel('Service of interest')).toHaveValue('software');

  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 430, height: 932 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(430);
  await showcase.getByRole('button', { name: 'Start a project' }).click();
  await expect(page.getByRole('dialog', { name: 'Tell us about your project.' }).getByLabel('Service of interest')).toHaveValue('software');
  await page.keyboard.press('Escape');
  await showcase.getByRole('link', { name: /Schools and colleges/ }).click();
  await expect(page).toHaveURL('/projects/school');
});

test('the software page plays its background once without controls and honors reduced motion', async ({ page }) => {
  await page.goto('/software-solutions');
  const hero = page.getByRole('region', { name: 'Software built around how you work.' });
  const video = hero.locator('video');
  await expect(hero.getByRole('button')).toHaveCount(1);
  await expect(hero.getByRole('button', { name: 'Discuss your software project' })).toBeVisible();
  await expect.poll(() => video.evaluate(el => el.currentTime)).toBeGreaterThan(0);
  await expect(video).toHaveJSProperty('controls', false);
  await expect(video).toHaveJSProperty('loop', false);
  expect(await video.evaluate(el => el.duration)).toBeLessThanOrEqual(5);
  await expect(video).toHaveJSProperty('ended', true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(video).toHaveCount(0);
  await expect.poll(() => hero.locator('img').evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
});

test('the full-width spotlight advances every three seconds and respects reduced motion', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 430, height: 932 });
  await page.goto('/');
  const feature = page.getByRole('region', { name: 'Custom software for your industry' });
  const clients = page.getByRole('region', { name: 'Companies we have worked for' });
  expect(await clients.evaluate(el => el.previousElementSibling?.classList.contains('hero'))).toBe(true);
  expect(await clients.evaluate(el => el.nextElementSibling?.classList.contains('software-spotlight'))).toBe(true);
  await clients.scrollIntoViewIfNeeded();
  const logos = clients.getByRole('list').locator('img');
  await expect(logos).toHaveCount(4);
  expect(await logos.evaluateAll(async images => {
    await Promise.all(images.map(image => image.decode()));
    return images.every(image => image.naturalWidth > 0);
  })).toBe(true);
  await feature.scrollIntoViewIfNeeded();
  expect(await feature.evaluate(el => [el.getBoundingClientRect().left, el.getBoundingClientRect().right, innerWidth])).toEqual([0, 430, 430]);
  await expect(feature.getByRole('button')).toHaveCount(0);

  const video = feature.locator('video');
  await expect(video).toHaveJSProperty('controls', false);
  const headline = feature.locator('.software-spotlight-tail');
  for (const [name, clip] of [['hotels', 'hospitality'], ['supermarkets', 'retail'], ['banks', 'finance'], ['companies', 'business']]) {
    await expect(headline).toHaveText(name);
    await expect(video).toHaveAttribute('src', `/media/software/spotlight/${clip}.mp4`);
    await expect.poll(() => video.evaluate(el => el.currentTime)).toBeGreaterThan(0);
    if (name === 'hotels') {
      await feature.getByRole('link', { name: 'Explore software solutions' }).focus();
      await expect(video).toHaveJSProperty('paused', true);
      await page.clock.fastForward(4000);
      await expect(headline).toHaveText('hotels');
      await feature.getByRole('link', { name: 'Explore software solutions' }).blur();
      await expect(video).toHaveJSProperty('paused', false);
    }
    await page.clock.fastForward(3000);
  }
  await expect(headline).toHaveText('companies');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(video).toHaveCount(0);
  await expect(headline).toHaveText('your industry');
});
