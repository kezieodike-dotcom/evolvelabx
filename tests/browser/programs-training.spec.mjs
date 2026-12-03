import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
});

test('program cards open dedicated pages when the schedule is empty', async ({ page }) => {
  await page.route('**/api/content', route => route.fulfill({ json: [] }));
  await page.goto('/services');
  const directory = page.getByRole('region', { name: 'Explore programs' });
  await expect(directory.getByRole('article')).toHaveCount(5);
  await expect(page.getByText('No upcoming dates announced.')).toHaveCount(0);
  const startup = directory.getByRole('link', { name: 'Startup Launchpad' });
  await startup.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/programs/startup-launchpad');
  await expect(page.getByRole('heading', { level: 1, name: 'Startup Launchpad' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'What to expect' })).toBeVisible();
  await page.getByRole('link', { name: 'All programs' }).click();
  await expect(directory).toBeVisible();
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
