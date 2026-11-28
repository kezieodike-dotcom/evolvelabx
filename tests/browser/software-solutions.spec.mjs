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
  await expect(cards).toHaveCount(4);
  await expect(cards.locator('.capability-art svg')).toHaveCount(4);
  await expect(cards.getByRole('heading', { name: 'Integrate AI into your workflow' })).toBeVisible();
  await expect(page.locator('#capabilities a[href="/services/websites"]')).toHaveCount(0);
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

test('the full-width spotlight plays each industry once and respects reduced motion', async ({ page }) => {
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
  const headline = feature.locator('.software-spotlight-tail');
  for (const [name, clip] of [['hotels', 'hospitality'], ['supermarkets', 'retail'], ['banks', 'finance'], ['companies', 'business']]) {
    await expect(headline).toHaveText(name);
    await expect(video).toHaveAttribute('src', `/media/software/spotlight/${clip}.mp4`);
    await expect.poll(() => video.evaluate(el => el.currentTime)).toBeGreaterThan(0);
    if (name === 'hotels') {
      await feature.getByRole('link', { name: 'Explore software solutions' }).focus();
      await expect(video).toHaveJSProperty('paused', true);
      await feature.getByRole('link', { name: 'Explore software solutions' }).blur();
      await expect(video).toHaveJSProperty('paused', false);
    }
    await video.evaluate(el => { el.currentTime = el.duration - 0.15; });
  }
  await expect(video).toHaveJSProperty('ended', true);
  await expect(headline).toHaveText('companies');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(video).toHaveCount(0);
  await expect(headline).toHaveText('your industry');
});
