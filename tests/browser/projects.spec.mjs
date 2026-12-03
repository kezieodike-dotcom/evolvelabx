import { test, expect } from '@playwright/test';
import { projects } from '../../shared/projects.mjs';
import { appPath, appDetails } from '../../shared/apps.mjs';

test('project showcase opens a complete build page and a scoped enquiry', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/');
  const showcase = page.getByRole('region', { name: 'Projects we build' });
  const activePage = showcase.locator('.integration-pages-slide:not([inert])');
  const links = activePage.getByRole('link');
  await expect(links).toHaveCount(6);
  expect(await showcase.evaluate(section => section.nextElementSibling?.id)).toBe('home-about');
  const iconColors = await activePage.locator('.capability-icon').evaluateAll(icons =>
    icons.map(icon => getComputedStyle(icon).backgroundColor));
  expect(new Set(iconColors).size).toBe(6);

  await showcase.getByRole('link', { name: 'View all project types' }).click();
  await expect(page).toHaveURL('/projects');
  const catalog = page.getByRole('region', { name: 'All project types' });
  const catalogLinks = catalog.getByRole('link');
  await expect(catalogLinks).toHaveCount(projects.length);
  expect(await catalogLinks.evaluateAll(items => items.map(item => item.getAttribute('href')).sort()))
    .toEqual(projects.map(project => project.path).sort());
  await page.goBack();

  await showcase.getByRole('link', { name: /Schools and colleges/ }).click();
  await expect(page).toHaveURL('/projects/school');
  await expect(page.getByRole('heading', { level: 1, name: 'Schools and colleges' })).toBeVisible();
  const gallery = page.getByRole('region', { name: 'How your school could run' });
  const picker = gallery.getByRole('group', { name: 'School software modules' });
  await expect(picker.getByRole('button')).toHaveCount(6);
  await expect(picker.getByRole('button', { name: 'Parent portal' })).toHaveAttribute('aria-pressed', 'true');
  await expect(gallery.getByText(/switch between their children/)).toBeVisible();
  for (const [title, file] of [
    ['Parent portal', 'parent-portal'], ['Results uploads', 'results'], ['Bursary', 'bursary'],
    ['Inventory', 'school-inventory'], ['Attendance', 'attendance'], ['Admissions', 'admissions'],
  ]) {
    const module = picker.getByRole('button', { name: title, exact: true });
    await module.click();
    await expect(module).toHaveAttribute('aria-pressed', 'true');
    const image = gallery.getByRole('img', { name: `${title} concept for a school` });
    await expect(image).toHaveAttribute('src', `/media/project-previews/school/${file}.webp`);
    expect(await image.evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBe(960);
  }
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download PDF proposal' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('school-proposal.pdf');
  expect(await download.failure()).toBeNull();
  await expect(page).toHaveTitle('Custom school management software | EVOLVELABX');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await page.getByRole('region', { name: 'From the first brief to launch' }).getByRole('button', { name: 'Request a consultation' }).click();
  const enquiry = page.getByRole('dialog', { name: 'Request a build for schools and colleges' });
  await expect(enquiry.getByLabel('Service of interest')).toHaveValue('software');
  await page.keyboard.press('Escape');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Project catalog' }).click();
  await expect(page).toHaveURL('/projects');
  await expect(catalog.getByRole('heading', { level: 1, name: 'All project types' })).toBeInViewport();
});

test('the supermarket project uses the same hero with retail footage', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/projects/supermarket');
  const hero = page.getByRole('region', { name: 'Supermarkets' });
  const video = hero.locator('video');
  await expect(video).toHaveAttribute('src', '/media/software/project-heroes/retail.mp4');
  await expect.poll(() => video.evaluate(media => media.currentTime)).toBeGreaterThan(0);
  await expect(video).toHaveJSProperty('loop', false);
  expect(await video.evaluate(media => media.duration)).toBeLessThanOrEqual(5);
  await expect(hero.getByRole('link', { name: 'All project types' })).toHaveCount(0);
  await expect(hero.getByText('Shops, stays and bookings')).toHaveCount(0);
  await expect(hero.getByRole('button', { name: /background video/ })).toHaveCount(0);
  await expect(hero.getByRole('link', { name: 'Download PDF proposal' })).toHaveAttribute('href', '/proposals/supermarket-proposal.pdf');
  const plan = page.getByRole('region', { name: 'Know what sold and what to reorder', exact: true });
  await expect(plan.getByRole('listitem')).toHaveCount(3);
  await expect(plan.getByRole('img')).toHaveAttribute('src', '/media/project-previews/supermarket/workflow.webp');

  await page.getByRole('region', { name: 'Related project types' }).getByRole('link', { name: 'Online stores' }).click();
  await expect(page).toHaveURL('/projects/online-store');
  const nextHero = page.getByRole('region', { name: 'Online stores' });
  await expect(nextHero.locator('video')).toHaveAttribute('src', '/media/software/project-heroes/retail.mp4');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(nextHero.locator('video')).toHaveCount(0);
  expect(await nextHero.locator('img.project-hero-photo').evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(0);
});

test('the home project carousel advances in groups of six', async ({ page }) => {
  await page.setViewportSize({ width: 1006, height: 985 });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.clock.install();
  await page.goto('/#projects-we-build');
  const pages = page.getByRole('group', { name: 'Project pages', exact: true });
  await pages.scrollIntoViewIfNeeded();
  await expect(pages.getByRole('group', { name: 'Page 1 of 4', exact: true }).getByRole('link')).toHaveCount(6);
  await page.clock.runFor(8400);
  const secondPage = pages.getByRole('group', { name: 'Page 2 of 4', exact: true });
  await expect(secondPage.getByRole('link')).toHaveCount(6);
  await expect(secondPage.getByRole('link').first()).toBeInViewport({ ratio: 0.8 });
  await expect(pages.getByRole('button', { name: /Show project page/ })).toHaveCount(0);
  await expect(pages.getByRole('button', { name: 'Pause project slides' })).toHaveCSS('clip-path', 'inset(50%)');
  await pages.focus();
  await pages.press('ArrowRight');
  await expect(pages.getByRole('group', { name: 'Page 3 of 4', exact: true }).getByRole('link')).toHaveCount(6);
});

test('app cards open mobile app pages with scoped enquiries and hotel remains a project', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/apps');
  const cards = page.locator('.apps-grid').getByRole('article');
  await expect(cards).toHaveCount(appDetails.length);
  expect(await cards.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('href'))))
    .toEqual(appDetails.map(app => appPath(app.id)));
  for (const card of await cards.all()) {
    await expect(card.getByRole('button').or(card.getByRole('link'))).toHaveCount(1);
    const preview = card.getByRole('img');
    await preview.scrollIntoViewIfNeeded();
    expect(await preview.evaluate(async image => { await image.decode(); return image.naturalWidth; })).toBeGreaterThan(0);
  }
  await expect(page.locator('.apps-grid #hotel')).toHaveCount(0);
  await page.setViewportSize({ width: 430, height: 932 });
  const catalogAction = page.getByRole('region', { name: 'Ready to build your app?' });
  await expect(page.getByRole('region', { name: 'Custom apps', exact: true }).getByRole('article')).toHaveCount(appDetails.filter(app => app.category === 'custom').length);
  await catalogAction.getByRole('button', { name: 'Discuss your app' }).click();
  const catalogEnquiry = page.getByRole('dialog', { name: 'Tell us about your project.' });
  await expect(catalogEnquiry.getByLabel('Service of interest')).toHaveValue('software');
  await page.keyboard.press('Escape');
  await expect(catalogEnquiry).toBeHidden();
  await page.locator('#banking .app-preview').click();
  await expect(page).toHaveURL('/apps/banking');
  await expect(page.getByRole('heading', { name: 'Fintech and banking apps', level: 1 })).toBeVisible();
  await expect(page.getByRole('img', { name: /Banking app mockup showing a naira wallet/ })).toBeVisible();
  await expect(page.getByText('Wallets and payments', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Enquire about this app' }).click();
  const enquiry = page.getByRole('dialog', { name: 'Request a build for fintech and banking apps' });
  await expect(enquiry.getByLabel('Service of interest')).toHaveValue('software');
  await page.keyboard.press('Escape');
  await expect(enquiry).toBeHidden();

  await page.goto('/apps/crypto-investment');
  await expect(page.getByRole('heading', { name: 'Crypto and investing apps', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'All mobile apps' }).click();
  await expect(page).toHaveURL('/apps');
  await page.goto('/projects/hotel');
  await expect(page.getByRole('heading', { name: 'Hotels and resorts', level: 1 })).toBeVisible();

  await page.goto('/solutions/retail');
  await page.getByRole('link', { name: 'Online stores', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Online stores' })).toBeVisible();
});

test('the hotel hero gives its video more space and plays it once', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/projects/hotel');
  const hero = page.getByRole('region', { name: 'Hotels and resorts' });
  const video = hero.locator('video');
  await expect(hero.getByRole('link', { name: 'All project types' })).toHaveCount(0);
  await expect(hero.getByText('Shops, stays and bookings')).toHaveCount(0);
  await expect(hero.getByRole('button', { name: /background video/ })).toHaveCount(0);
  expect((await hero.boundingBox()).height).toBeGreaterThan(540);
  await expect(video).toHaveAttribute('src', '/media/software/hotel-hero.mp4');
  await expect.poll(() => video.evaluate(media => media.currentTime)).toBeGreaterThan(0);
  expect(await video.evaluate(media => media.duration)).toBeLessThanOrEqual(5);
  await expect(video).toHaveJSProperty('ended', true);
  await expect(hero.getByRole('link', { name: 'Download PDF proposal' })).toHaveAttribute('href', '/proposals/hotel-proposal.pdf');
  await hero.getByRole('button', { name: 'Discuss this project' }).click();
  await expect(page.getByRole('dialog', { name: 'Request a build for hotels and resorts' })).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(video).toHaveCount(0);
  expect(await hero.locator('img.project-hero-photo').evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(0);
});

test('the hotel project shows department previews, planning guides and FAQs', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/projects/hotel');
  const gallery = page.getByRole('region', { name: 'See what it could look like' });
  await expect(gallery.getByRole('img')).toHaveCount(6);
  for (const title of ['Kitchen inventory', 'Finance department', 'Manager overview']) {
    const image = gallery.getByRole('img', { name: `${title} concept for Hotels and resorts` });
    await image.scrollIntoViewIfNeeded();
    expect(await image.evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBe(960);
  }
  await expect(page.getByRole('heading', { name: 'What we can build for you' })).toHaveCount(0);
  const review = page.getByRole('region', { name: 'Client review', exact: true });
  await expect(review.getByText('Fictional review and portrait')).toBeVisible();
  await expect(review.locator('blockquote')).toContainText('the front desk');
  await expect(review.getByText('Hotel operations manager')).toBeVisible();
  await review.scrollIntoViewIfNeeded();
  const portrait = review.locator('img');
  await expect(portrait).toHaveAttribute('src', '/media/project-reviews/hotel.webp');
  expect(await portrait.evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(0);
  const resources = page.getByRole('region', { name: 'Guides to plan your build' });
  await expect(resources.getByRole('link', { name: /Hotel direct booking website checklist/ })).toHaveAttribute('href', '/blog/hotel-direct-booking-website');
  await expect(resources.locator('.editorial-scroll')).toHaveCSS('overflow-x', 'auto');

  const faq = page.getByRole('region', { name: 'Frequently asked questions' });
  const answer = faq.getByText(/Each team can have its own tools/);
  await expect(answer).toBeHidden();
  await faq.getByText('Can the kitchen, front desk and finance team have different views?').click();
  await expect(answer).toBeVisible();
  await faq.getByRole('button', { name: 'Ask us a question' }).click();
  await expect(page.getByRole('dialog', { name: 'Ask a question' }).getByLabel('Your question')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(430);
});
