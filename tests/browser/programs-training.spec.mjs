import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
});

test('program previews keep detail behind keyboard-accessible disclosures', async ({ page }) => {
  await page.goto('/services');
  await expect(page.getByRole('heading', { level: 1, name: 'Programs & projects' })).toBeVisible();
  const cards = page.getByRole('main').getByRole('article');
  await expect(cards).toHaveCount(5);
  await expect(page.getByText('Sample lineup')).toBeVisible();
  const startup = cards.filter({ has: page.getByRole('heading', { name: 'Startup Launchpad' }) });
  const detail = startup.getByText('A cohort for early-stage founders', { exact: false });
  await expect(detail).toBeHidden();
  const more = startup.locator('summary').filter({ hasText: 'View more' });
  await more.focus();
  await expect(more).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(detail).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(detail).toBeHidden();
});

test('the training page opens a training-specific enquiry in one click', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/services');
  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Training', exact: true }).click();
  await expect(page).toHaveURL('/solutions');
  await expect(page.getByRole('heading', { level: 1, name: 'Training for organizations' })).toBeVisible();
  await page.getByRole('button', { name: 'Plan your team training', exact: true }).click();
  await expect(page.getByRole('dialog').getByLabel('Service of interest')).toHaveValue('training');
});
