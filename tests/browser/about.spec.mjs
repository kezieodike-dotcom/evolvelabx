import { test, expect } from '@playwright/test';

test('About introduces the owners, links to the developers and opens enquiry forms on demand', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/contact?utm_campaign=example');
  await expect(page).toHaveURL('/about?utm_campaign=example');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: 'We build software and help teams use it.' })).toBeVisible();
  await expect(main.getByRole('heading', { name: 'Paul Light' })).toBeVisible();
  await expect(main.getByRole('heading', { name: 'Chikezie Emmanuel' })).toBeVisible();
  await expect(main.locator('form')).toHaveCount(0);

  await main.getByRole('link', { name: 'View our developers' }).click();
  await expect(page).toHaveURL(/#developers$/);
  await expect(main.getByRole('heading', { name: 'Our development team' })).toBeInViewport();

  const actions = [
    ['Hire a developer', 'Hire a developer', 'software'],
    ['Request a Proposal', 'Tell us about your project.', ''],
    ['Discuss a Partnership', 'Discuss a partnership', 'partnership'],
    ['Contact the team', 'Contact the team'],
    ['Ask a question', 'Ask a question'],
  ];
  for (const [label, title, interest] of actions) {
    const action = main.getByRole('button', { name: label, exact: true }).first();
    await action.click();
    const dialog = page.getByRole('dialog', { name: title, exact: true });
    await expect(dialog.getByLabel('Full name')).toBeVisible();
    if (interest === undefined) await expect(dialog.getByLabel('Email', { exact: true })).toBeVisible();
    else await expect(dialog.getByLabel('Service of interest')).toHaveValue(interest);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(action).toBeFocused();
  }

  const faq = main.getByRole('region', { name: 'Frequently asked questions' });
  const question = faq.locator('summary').filter({ hasText: 'Can you train our team?' });
  await question.focus();
  await expect(question).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(faq.getByText(/We run online and on-site workshops/)).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 900 });
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(navigation.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');
  await expect(navigation.getByRole('link', { name: /^(Contact|Insights)$/ })).toHaveCount(0);
});

test('the retired Insights page and article URLs return the site 404', async ({ page }) => {
  for (const path of ['/insights', '/insights/start-with-the-workflow']) {
    const response = await page.goto(path);
    expect(response.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Let’s get you back on track.' })).toBeVisible();
  }
});
