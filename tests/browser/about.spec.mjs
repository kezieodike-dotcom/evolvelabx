import { test, expect } from '@playwright/test';

test('About is the contact destination and the inline form starts at its fields', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/contact?utm_campaign=example');
  await expect(page).toHaveURL('/about?utm_campaign=example');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: 'What’s your next move?' })).toBeVisible();
  await expect(main.getByText('A conversation is a good start.')).toHaveCount(0);
  await expect(main.getByText('Technology is the tool.', { exact: false })).toHaveCount(0);
  await expect(main.getByRole('form', { name: 'Contact Evolvelabx' }).getByLabel('Full name')).toBeVisible();
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');
  await expect(navigation.getByRole('link', { name: /^(Contact|Insights)$/ })).toHaveCount(0);
  await main.getByRole('button', { name: 'Request a Proposal' }).click();
  await expect(page.getByRole('dialog', { name: 'Tell us about your project.' })).toBeVisible();
});

test('the retired Insights page and article URLs return the site 404', async ({ page }) => {
  for (const path of ['/insights', '/insights/start-with-the-workflow']) {
    const response = await page.goto(path);
    expect(response.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Let’s get you back on track.' })).toBeVisible();
  }
});
