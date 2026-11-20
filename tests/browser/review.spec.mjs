import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
});
test('sharing metadata stays complete and unique after internal navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
  await page.getByRole('link', { name: 'Explore our services', exact: true }).click();
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://evolvelabx.vercel.app/services');
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute('content', /services/i);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', /consulting/i);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
  await page.goto('/admin');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});
test('content refresh preserves the visitor’s keyboard position', async ({ page }) => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route('**/api/content', async route => { await gate; await route.fulfill({ json: [{ kind: 'service', slug: 'consulting', title: 'Practical technology consulting', summary: 'Updated introduction', body: 'Updated body', status: 'published' }] }); });
  await page.goto('/services/consulting');
  const action = page.locator('.detail-hero').getByRole('button'); await action.focus();
  release();
  await expect(page.getByRole('heading', { name: 'Practical technology consulting', exact: true })).toBeVisible();
  await expect(action).toBeFocused();
});
test('filters expose selection and announce useful search results', async ({ page }) => {
  await page.goto('/insights');
  await page.getByRole('searchbox').fill('  workflow  ');
  await expect(page.getByRole('status')).toContainText('1');
  await expect(page.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: 'Before you automate, understand the workflow.', exact: true })).toBeVisible();
  await page.getByRole('searchbox').fill('no-such-topic');
  await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('3');
});
test('server validation is associated with controls and recovers focus', async ({ page }) => {
  await page.route('**/api/leads', route => route.fulfill({ status: 400, json: { error: 'Please check the highlighted fields.', fields: { interest: 'Select a listed service.', message: 'Please add more detail.' } } }));
  await page.goto('/contact');
  await page.getByLabel('Full name', { exact: true }).fill('Browser test');
  await page.getByLabel('Business email', { exact: true }).fill('test@example.org');
  await page.getByLabel('Company name', { exact: true }).fill('Test company');
  await page.getByLabel('Country', { exact: true }).fill('Nigeria');
  await page.getByLabel('Service of interest', { exact: true }).selectOption('consulting');
  await page.getByLabel('What would you like to improve?', { exact: true }).fill('A test description long enough for the native validation.');
  await page.getByRole('checkbox', { name: /I agree/ }).check();
  await page.getByRole('button', { name: 'Send your request' }).click();
  const interest = page.getByLabel('Service of interest', { exact: true });
  await expect(interest).toBeFocused(); await expect(interest).toHaveAccessibleDescription('Select a listed service.');
  await expect(page.getByLabel('What would you like to improve?', { exact: true })).toHaveAccessibleDescription('Please add more detail.');
});
test('clicking inside dialog padding does not discard the form', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Book a Consultation', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.click({ position: { x: 5, y: 5 } });
  await expect(dialog).toBeVisible();
  await page.mouse.click(2, 2); await expect(dialog).toBeHidden();
});

test('archived offerings disappear from homepage, footer and enquiry options', async ({ page }) => {
  await page.route('**/api/content', route => route.fulfill({ json: [{ kind: 'solution', slug: 'hospitality', status: 'archived' }, { kind: 'service', slug: 'websites', status: 'archived' }] }));
  await page.goto('/');
  await expect(page.locator('.hospitality-feature')).toHaveCount(0);
  await expect(page.locator('a[href="/services/websites"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Book a Consultation', exact: true }).first().click();
  await expect(page.getByRole('dialog').locator('option[value="websites"]')).toHaveCount(0);
});
