import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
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
  await expect(cards).toHaveCount(5);
  await expect(cards.locator('.capability-art svg')).toHaveCount(5);
  await feature.getByRole('link', { name: 'Explore software solutions' }).click();
  await expect(page).toHaveURL('/software-solutions');
  await expect(navigation.getByRole('link', { name: 'Home', exact: true })).toBeVisible();
  for (const sector of ['Hotels & hospitality', 'Supermarkets & retail', 'Banks & financial services', 'Companies & organizations']) {
    await expect(page.getByRole('heading', { name: sector })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Discuss your software project' }).click();
  await expect(page.getByRole('dialog').getByLabel('Service of interest')).toHaveValue('software');
});

test('the software page plays a pausable background and honors reduced motion', async ({ page }) => {
  await page.goto('/software-solutions');
  const video = page.locator('main video');
  await expect.poll(() => video.evaluate(el => el.currentTime)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Pause background video' }).click();
  await expect.poll(() => video.evaluate(el => el.paused)).toBe(true);
  await page.getByRole('button', { name: 'Play background video' }).click();
  await expect.poll(() => video.evaluate(el => el.paused)).toBe(false);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(video).toHaveCount(0);
});

test('the homepage preview plays briefly without controls and honors reduced motion', async ({ page }) => {
  await page.goto('/');
  const feature = page.getByRole('region', { name: 'Custom software for your industry' });
  await feature.scrollIntoViewIfNeeded();
  await expect(feature.getByRole('group', { name: 'Choose an industry' })).toHaveCount(0);
  await expect(feature.getByRole('button')).toHaveCount(0);
  const video = feature.locator('video');
  await expect.poll(() => video.evaluate(el => el.currentTime)).toBeGreaterThan(0);
  await expect.poll(() => video.evaluate(el => el.paused)).toBe(true);
  const stoppedAt = await video.evaluate(el => el.currentTime);
  expect(stoppedAt).toBeGreaterThanOrEqual(3.9);
  expect(stoppedAt).toBeLessThan(5);
  await page.getByRole('heading', { level: 1 }).scrollIntoViewIfNeeded();
  await feature.scrollIntoViewIfNeeded();
  await expect(video).toHaveJSProperty('paused', true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(video).toHaveCount(0);
});
