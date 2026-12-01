import { test, expect } from '@playwright/test';

test('homepage links reach the blog article and impact page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/');
  const blog = page.getByRole('region', { name: 'From the blog' });
  await expect(blog.getByRole('article')).toHaveCount(3);
  await blog.getByRole('link', { name: 'View all articles' }).click();
  const directory = page.getByRole('region', { name: 'All articles' });
  await expect(directory.getByRole('article').count()).resolves.toBeGreaterThanOrEqual(6);
  await directory.getByRole('link', { name: /Hotel direct booking website checklist/ }).click();
  await expect(page).toHaveURL('/blog/hotel-direct-booking-website');
  await expect(page.getByRole('heading', { name: 'Hotel direct booking website checklist', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore hotel and resort software' })).toHaveAttribute('href', '/projects/hotel');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/blog\/hotel-direct-booking-website$/);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');

  await page.goto('/');
  await page.getByRole('region', { name: 'Our impact' }).getByRole('link', { name: 'View more' }).click();
  await expect(page).toHaveURL('/impact');
  await expect(page.getByRole('heading', { level: 1, name: 'Our impact' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Edutu' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Top100 Africa Future Leaders' })).toBeVisible();
});

test('a bundled article can be read without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto('/blog/supermarket-inventory-management');
    await expect(page.getByRole('heading', { name: 'Supermarket inventory management checklist', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Compare records with real counts' })).toBeVisible();
  } finally {
    await context.close();
  }
});
