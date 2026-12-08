import { test, expect } from '@playwright/test';
import { projectGroups, projects } from '../../shared/projects.mjs';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
});

test('the home headline and industry examples stay readable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto('/');
  const hero = page.locator('.hero');
  const heading = hero.getByRole('heading', { name: 'We plan, build, and manage the technology your business runs on.', exact: true });
  await expect(heading).toBeVisible();
  await expect(heading.locator('em')).toHaveText('technology');
  await expect(hero.getByText('Custom software, AI automation, and hands-on training for schools, hotels, banks, and growing businesses.', { exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const actionPosition = (await hero.getByRole('button', { name: 'Book a Consultation' }).boundingBox()).y;
  await page.clock.fastForward(9000);
  await expect(heading).toBeVisible();
  expect((await hero.getByRole('button', { name: 'Book a Consultation' }).boundingBox()).y).toBe(actionPosition);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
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
  const businessIdea = page.getByRole('region', { name: 'Have a new business idea? Let us be your tech team.' });
  expect(await feature.evaluate(el => el.nextElementSibling?.id)).toBe('business-idea');
  expect(await businessIdea.evaluate(el => el.nextElementSibling?.id)).toBe('capabilities');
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

test('the business idea section links to the tech team service and its enquiry', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.route('**/api/content', route => route.fulfill({ json: [] }));
  await page.route('**/api/portal/config', route => route.fulfill({
    json: { demoAvailable: false, softwareRequests: true, softwarePublicEntry: true },
  }));
  await page.goto('/');
  await page.locator('#business-idea').getByRole('link', { name: 'Learn more' }).click({ timeout: 5000 });
  await expect(page).toHaveURL('/tech-team');
  await page.reload();
  const heading = page.getByRole('heading', { level: 1, name: 'Your tech team, from first build to daily support.' });
  await expect(heading).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hosting and domains' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Staff access' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Backups and recovery' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Maintenance and support' })).toBeVisible();
  await expect(page.getByRole('img', { name: /Sample Evolve workspace/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Explore workflow automation' })).toHaveAttribute('href', '/services/automation');
  const faq = page.getByRole('region', { name: 'Common questions' });
  const answer = faq.getByText('A short note is enough to start.', { exact: false });
  await expect(answer).toBeHidden();
  await faq.getByText('Do I need a full project brief?', { exact: true }).press('Enter');
  await expect(answer).toBeVisible();
  const resourceCards = page.getByRole('region', { name: 'Plan your project', exact: true });
  await expect(resourceCards.getByRole('link', { name: /Software project brief/ })).toHaveAttribute('href', '/resources/software-project-brief');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(430);

  const hero = page.getByRole('region', { name: 'Your tech team, from first build to daily support.' });
  const cta = hero.getByRole('button', { name: 'Talk to our tech team' });
  await cta.click();
  const form = page.getByRole('dialog', { name: 'Tell us about your tech needs' });
  await expect(form.getByLabel('Service of interest')).toHaveValue('software');
  await expect(form.getByLabel('Business or idea name')).toBeVisible();
  await expect(form.getByLabel('What would you like help with?')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(cta).toBeFocused();

  const closingLink = page.getByRole('region', { name: 'Ready to plan your project?' }).getByRole('link', { name: 'Get started' });
  await expect(closingLink).toHaveAttribute('href', '/portal/start');
  const getStarted = hero.getByRole('link', { name: 'Get started' });
  await expect(getStarted).toHaveAttribute('href', '/portal/start', { timeout: 5000 });
  await getStarted.click();
  await expect(page).toHaveURL('/portal/start');
  await expect(page.getByRole('heading', { name: 'Start a software project' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send me a link' })).toBeVisible();
  await page.getByRole('link', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/portal?return=start');
  await expect(page.getByRole('heading', { name: 'Sign in to Evolve' })).toBeVisible();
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

test('the full-width spotlight cycles through still images every two seconds and respects reduced motion', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 430, height: 932 });
  await page.goto('/');
  const feature = page.getByRole('region', { name: 'Custom software for your industry' });
  const clients = page.getByRole('region', { name: 'Our clients' });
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

  await expect(feature.locator('video')).toHaveCount(0);
  const current = feature.locator('img.is-current');
  const headline = feature.locator('.software-spotlight-tail');
  for (const [name, still] of [['hotels', 'hospitality'], ['supermarkets', 'retail'], ['banks', 'finance'], ['companies', 'business']]) {
    await expect(headline).toHaveText(name);
    await expect(current).toHaveAttribute('src', `/media/software/spotlight/${still}.webp`);
    expect(await current.evaluate(async image => { await image.decode(); return image.naturalWidth; })).toBeGreaterThan(0);
    if (name === 'hotels') {
      await feature.getByRole('link', { name: 'Explore software solutions' }).focus();
      await page.clock.fastForward(4000);
      await expect(headline).toHaveText('hotels');
      await feature.getByRole('link', { name: 'Explore software solutions' }).blur();
    }
    await page.clock.fastForward(2000);
  }
  await expect(headline).toHaveText('hotels');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.fastForward(4000);
  await expect(headline).toHaveText('your industry');
  await expect(current).toHaveAttribute('src', '/media/software/spotlight/hospitality.webp');
});
