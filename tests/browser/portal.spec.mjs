import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { createApp } from '../../server/app.mjs';

async function expectPortalTitle(page, title, organization) {
  const header = page.locator('.portal-topbar');
  await expect(header.getByRole('img', { name: 'Evolvelabx' })).toBeVisible();
  await expect(header.getByRole('heading', { name: title, level: 1 })).toBeVisible();
  await expect(header).not.toContainText(organization);
  await expect(page.locator('#portal-main').getByRole('heading', { name: title, level: 1 })).toHaveCount(0);
  await expect(page.locator('.portal-app footer')).toHaveCount(0);
}

async function portalFixture(run) {
  const adminToken = randomUUID();
  const password = randomUUID() + '-client';
  const previousOrigin = process.env.APP_URL;
  const { app, db } = createApp({ database: ':memory:', adminToken, cloudflare: {}, production: false });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  process.env.APP_URL = origin;
  async function staffAction(body) {
    const response = await fetch(origin + '/api/admin/portal/actions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    expect(response.ok, result.error || body.action).toBe(true);
    return result;
  }
  try {
    const { organization } = await staffAction({ action: 'create_organization', name: 'Baobab Trading' });
    const { id: orgId } = organization;
    const { token } = await staffAction({ action: 'invite_user', orgId, email: 'owner@example.org', name: 'Kelechi Okafor', role: 'admin' });
    const { project } = await staffAction({ action: 'create_project', orgId, name: 'Warehouse launch', ownerName: 'Evolve delivery', summary: 'Inventory reporting and stock reconciliation.' });
    const reviewDate = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
    const rolloutDate = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);
    const { milestone } = await staffAction({ action: 'create_milestone', orgId, projectId: project.id, title: 'Inventory reporting', dueDate: reviewDate, position: 0 });
    await staffAction({ action: 'create_milestone', orgId, projectId: project.id, title: 'Pilot rollout', dueDate: rolloutDate, position: 1 });
    await staffAction({ action: 'publish_update', orgId, projectId: project.id, body: 'The stock report is ready for review.' });
    await staffAction({ action: 'submit_deliverable', orgId, milestoneId: milestone.id, version: 'v1', summary: 'Verify the totals and export controls.', url: 'https://example.org/report-review' });
    await run({ origin, orgId, token, password, project, milestone, staffAction, adminToken });
  } finally {
    await new Promise(resolve => {
      server.close(resolve);
      server.closeAllConnections();
    });
    db.close();
    if (previousOrigin === undefined) delete process.env.APP_URL; else process.env.APP_URL = previousOrigin;
  }
}

test('mobile footer opens the branded client sign-in', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('evx-analytics', 'declined'));
  await page.goto('/');
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('button', { name: 'Close menu' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Client portal', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Close menu' }).click();
  await page.getByRole('contentinfo').getByRole('link', { name: 'Client portal', exact: true }).click();
  await expect(page).toHaveURL(/\/portal$/);
  await expect(page.getByRole('img', { name: 'Evolvelabx', exact: true }).first()).toBeVisible();
  await expect.poll(() => page.locator('img[src$="/brand/evolve-portal-path.svg"]').evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByLabel(/email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i).first()).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(page.getByRole('button', { name: /open workspace|sign in/i }).first()).toHaveCSS('background-color', 'rgb(8, 116, 67)');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('a referral leads to a public enquiry and carries its reference only on submission', async ({ page }) => {
  let submitted;
  await page.route('**/api/leads', async route => {
    submitted = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { id: 'EVX-BROWSER', bookingStatus: 'not-requested' } });
  });
  await page.goto('/refer/evolve_test_reference');
  await expect(page.getByRole('heading', { name: 'Tell us what your business needs.' })).toBeVisible();
  expect(submitted).toBeUndefined();
  await page.getByRole('button', { name: 'Send an enquiry' }).click();
  await page.getByLabel('Full name').fill('Prospective customer');
  await page.getByLabel('Business email').fill('buyer@example.org');
  await page.getByLabel('Company name').fill('Example Ltd');
  await page.getByLabel('Country').fill('Nigeria');
  await page.getByLabel('Service of interest').selectOption('software');
  await page.getByRole('textbox', { name: 'What would you like to improve?' }).fill('Our staff need a reliable customer portal for an upcoming project.');
  await page.getByRole('checkbox', { name: /I agree/ }).check();
  await page.getByRole('button', { name: 'Send your request' }).click();
  await expect(page.getByText('Your request is recorded.')).toBeVisible();
  expect(submitted).toMatchObject({ source: '/refer', referralCode: 'evolve_test_reference' });
});

test('a mobile client joins, approves delivery, tracks a bug and shares a referral', async ({ page }, testInfo) => {
  page.setDefaultTimeout(10_000);
  await page.setViewportSize({ width: 320, height: 760 });
  await portalFixture(async ({ origin, orgId, token, password, project, milestone, staffAction, adminToken }) => {
    await page.goto(origin + '/portal/invite#token=' + token);
    const accept = page.getByRole('button', { name: 'Accept invitation' });
    await expect(accept).toBeVisible();
    const email = page.getByLabel(/Work email|Email address/i);
    if (await email.count()) await email.fill('owner@example.org');
    await page.getByLabel(/password/i).first().fill(password);
    await accept.click();
    await expect(page).toHaveURL(origin + '/portal');
    await expectPortalTitle(page, 'Overview', 'Baobab Trading');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.screenshot({ path: testInfo.outputPath('evolve-client-home-320.png') });

    await page.goto(origin + '/portal/projects/' + project.id);
    await expect(page.getByRole('heading', { name: 'Warehouse launch' })).toBeVisible();
    await expect(page.getByText('0 of 2 milestones complete', { exact: true })).toBeVisible();
    await expect(page.getByText('Ready for your review', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open deliverable' })).toHaveAttribute('href', 'https://example.org/report-review');
    await expect(page.getByLabel('What should change?')).toBeHidden();
    await page.getByRole('button', { name: 'Request changes', exact: true }).click();
    await page.getByLabel('What should change?').fill('Include the opening stock figures.');
    await page.getByRole('button', { name: 'Send change request', exact: true }).click();
    await expect(page.getByText('Changes requested', { exact: true }).filter({ visible: true }).first()).toBeVisible();
    await staffAction({ action: 'submit_deliverable', orgId, milestoneId: milestone.id, version: 'v2', summary: 'Opening stock figures added.' });
    await page.reload();
    await page.getByRole('button', { name: 'Accept deliverable', exact: true }).click();
    await expect(page.getByText('1 of 2 milestones complete', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pilot rollout', exact: true })).toBeVisible();
    await page.getByText('All milestones', { exact: true }).click();
    await expect(page.getByText('Inventory reporting', { exact: true }).filter({ visible: true }).first()).toBeVisible();
    await page.getByText('Reported issues', { exact: true }).click();
    await page.getByRole('button', { name: 'Report an issue', exact: true }).click();
    await expect(page).toHaveURL(origin + '/portal/support/new?project=' + project.id);

    await page.getByLabel(/What is broken|What needs attention|Title|Summary/i).first().fill('Inventory export is blank');
    const affected = page.getByLabel(/Affected (feature|system)|Feature or screen|System or screen/i);
    if (await affected.count()) await affected.first().fill('Inventory export');
    await page.getByLabel(/Describe the issue|Description|What happened|^Details/i).first().fill('July inventory exports open with a blank report.');
    await page.getByLabel(/Business impact/i).first().fill('The finance team cannot reconcile stock.');
    await page.getByRole('button', { name: /Send request|Report issue|Report bug|Submit request|Submit bug/i }).click();
    const createdIssue = page.getByRole('heading', { name: 'Inventory export is blank' });
    const listedIssue = page.getByRole('button', { name: /Inventory export is blank/ });
    await expect(createdIssue.or(listedIssue)).toBeVisible();
    if (await listedIssue.isVisible()) await listedIssue.click();
    await expect(createdIssue).toBeVisible();
    const publicId = new URL(page.url()).pathname.split('/').at(-1);
    expect(publicId).toMatch(/^EVX-/);
    const screenshot = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#087443' } }).png().toBuffer();
    await page.getByLabel(/screenshot/i).setInputFiles({ name: 'inventory.png', mimeType: 'image/png', buffer: screenshot });
    await expect(page.getByRole('link', { name: /inventory\.webp/ })).toBeVisible();
    const staff = await page.context().newPage();
    staff.setDefaultTimeout(10_000);
    await staff.setViewportSize({ width: 1440, height: 1000 });
    await staff.goto(origin + '/admin');
    await staff.getByLabel('Staff token', { exact: true }).fill(adminToken);
    await staff.getByRole('button', { name: 'Sign in', exact: true }).click();
    await staff.getByRole('button', { name: 'Clients', exact: true }).click();
    await staff.getByRole('navigation', { name: 'Client operations' }).getByRole('button', { name: 'Support', exact: true }).click();
    await staff.locator('summary').filter({ hasText: 'Inventory export is blank' }).click();
    await staff.getByLabel('Message', { exact: true }).fill('We found and corrected the report filter.');
    await staff.getByRole('button', { name: 'Save message', exact: true }).click();
    await expect(staff.getByText('Message saved.', { exact: true })).toBeVisible();
    await staff.getByLabel('Resolution and steps to verify', { exact: true }).fill('Open and export the inventory report again.');
    await staff.getByLabel('Release or location', { exact: true }).fill('Inventory patch 1.1');
    await staff.getByRole('button', { name: 'Send for verification', exact: true }).click();
    await expect(staff.getByText('Resolution published.', { exact: true })).toBeVisible();
    await staff.close();
    await page.reload();
    await expect(page.getByText('We found and corrected the report filter.')).toBeVisible();
    await page.getByRole('button', { name: /Confirm fix|Confirm resolution/i }).click();
    await expect(page.getByText(/^Closed$/).first()).toBeVisible();
    await page.goto(origin + '/portal/support');
    await expectPortalTitle(page, 'Support', 'Baobab Trading');
    await page.getByRole('button', { name: 'Open', exact: true }).click();
    await expect(page.getByText('No open requests.')).toBeVisible();
    await page.getByRole('button', { name: 'Closed', exact: true }).click();
    await expect(listedIssue).toBeVisible();
    await listedIssue.click();
    await page.getByLabel(/why reopen|reopen reason/i).fill('The export is still blank on mobile.');
    await page.getByRole('button', { name: /reopen request|reopen ticket/i }).click();
    await expect(page.getByText('The export is still blank on mobile.', { exact: true })).toBeVisible();
    await expect(page.getByText(/^In progress$/).first()).toBeVisible();

    await page.goto(origin + '/portal/features/new?project=' + project.id);
    await expect(page.getByRole('button', { name: 'Previous requests', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Previous requests', exact: true }).click();
    await expect(page).toHaveURL(/\/portal\/features\/history/);
    await expect(page.getByText('No feature requests yet.')).toBeVisible();
    await page.goBack();
    await page.getByRole('button', { name: 'Start a new request', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Choose a project', exact: true })).toBeVisible();
    await expect(page.getByLabel('Project', { exact: true })).toHaveValue(project.id);
    await expect(page.locator('.portal-form-card')).toHaveCount(0);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel(/What should we add/i).fill('Scheduled inventory email');
    await page.getByLabel(/Why would this help/i).fill('Send inventory totals before the weekly planning meeting.');
    await page.getByLabel(/Feature area/i).fill('Reporting');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.goBack();
    await expect(page.getByLabel(/What should we add/i)).toHaveValue('Scheduled inventory email');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel(/Who would use it/i).fill('Stock control managers');
    await page.getByLabel(/Business impact/i).fill('Faster stock reconciliation.');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Review your request', exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText('Scheduled inventory email', { exact: true })).toBeVisible();
    await expect(page.getByText('Reporting', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Send feature request/i }).click();
    await expect(page.getByText('Scheduled inventory email', { exact: true }).first()).toBeVisible();
    const workspace = await page.request.get(origin + '/api/portal/workspace?orgId=' + orgId).then(response => response.json());
    const feature = workspace.features.find(item => item.title === 'Scheduled inventory email');
    expect(feature?.status).toBe('Submitted');
    await staffAction({ action: 'reply_feature', orgId, featureId: feature.id, message: 'Who should receive the email?' });
    await page.reload();
    await expect(page.getByText('Who should receive the email?')).toBeVisible();
    await page.getByRole('textbox', { name: /ask about this feature/i }).fill('The warehouse managers.');
    await page.getByRole('button', { name: /send clarification|send reply/i }).click();
    await expect(page.getByText('The warehouse managers.', { exact: true })).toBeVisible();
    await staffAction({ action: 'set_feature_scope', orgId, featureId: feature.id, status: 'Awaiting approval',
      decisionReason: 'Add a weekly email with the approved inventory report.', proposedCost: '₦40,000', proposedSchedule: 'Adds two working days.' });
    await page.goto(origin + '/portal/features/' + feature.id);
    await expect(page.getByText('₦40,000', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /Approve scope|Approve feature/i }).click();
    await expect(page.getByText(/^Planned$/).first()).toBeVisible();
    await staffAction({ action: 'set_feature_scope', orgId, featureId: feature.id, status: 'Planned', milestoneId: milestone.id });
    await page.getByRole('button', { name: 'Previous requests', exact: true }).click();
    await expect(page.getByRole('button', { name: /Scheduled inventory email/ })).toBeVisible();

    await page.goto(origin + '/portal/recommend');
    const referral = page.getByText(new RegExp(origin.replaceAll('.', '\\.') + '/refer/')).first();
    await expect(referral).toBeVisible();
    await page.goto(origin + '/portal/account');
    await expectPortalTitle(page, 'Account & plan', 'Baobab Trading');
    await page.getByRole('link', { name: 'Workspace & plan', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Workspace' })).toContainText('Baobab Trading');
    await page.getByText('Invite a team member', { exact: true }).click();
    await page.getByLabel('Full name', { exact: true }).fill('Obinna James');
    await page.getByLabel('Work email', { exact: true }).fill('warehouse@example.org');
    await page.getByRole('button', { name: 'Create invitation', exact: true }).click();
    await expect(page.getByLabel('Private invitation link', { exact: true })).toHaveValue(/\/portal\/invite#token=/);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(origin + '/portal');
    await expectPortalTitle(page, 'Overview', 'Baobab Trading');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
    await page.screenshot({ path: testInfo.outputPath('evolve-client-home-1440.png') });
  });
});

test('managed support works for a paid client with zero projects', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await portalFixture(async ({ origin, password, staffAction }) => {
    const { organization } = await staffAction({ action: 'create_organization', name: 'Cedar Operations' });
    const orgId = organization.id;
    const { token } = await staffAction({ action: 'invite_user', orgId, email: 'manager@cedar.example', name: 'Cedar manager', role: 'admin' });
    await staffAction({ action: 'set_service_plan', orgId, active: false, planName: 'Managed support pilot', systems: ['Email and calendar'],
      phone: '+234 700 000 0000', coverageText: 'Weekdays from 09:00 to 18:00', includedHours: 14, includedVisits: 1 });
    const supportRequest = page.getByRole('button', { name: /get support|new support request/i });
    await page.goto(origin + '/portal/invite#token=' + token);
    const email = page.getByLabel(/Work email|Email address/i);
    if (await email.count()) await email.fill('manager@cedar.example');
    await page.getByLabel(/password/i).first().fill(password);
    await page.getByRole('button', { name: 'Accept invitation' }).click();
    await expectPortalTitle(page, 'Overview', 'Cedar Operations');
    await expect(supportRequest).toHaveCount(0);
    await staffAction({ action: 'verify_service_payment', orgId, paymentReference: 'pilot-verified', cleared: true });
    await page.reload();
    await expect(supportRequest.first()).toBeVisible();
    await expect(page.getByRole('button', { name: /project bug/i })).toHaveCount(0);
    await page.getByRole('button', { name: 'View service plan', exact: true }).click();
    await expect(page).toHaveURL(origin + '/portal/account/plan');
    await expectPortalTitle(page, 'Account & plan', 'Cedar Operations');
    await expect(page.getByRole('heading', { name: 'Managed support pilot' })).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Support hours used' })).toHaveAttribute('max', '14');
    await expect(page.getByRole('region', { name: 'Coverage' })).toContainText('Email and calendar');
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download monthly CSV' }).click();
    await expect((await download).suggestedFilename()).toMatch(/\.csv$/);
    await page.goto(origin + '/portal/support');
    await expectPortalTitle(page, 'Support', 'Cedar Operations');
    await expect(page.getByRole('link', { name: 'Call +234 700 000 0000' })).toHaveAttribute('href', 'tel:+234 700 000 0000');
    await supportRequest.first().click();
    await page.getByLabel(/what needs attention|summary|title/i).first().fill('A mailbox is unavailable');
    const system = page.getByLabel(/Affected system/i).first();
    if (await system.evaluate(input => input.tagName) === 'SELECT') await system.selectOption({ label: 'Email and calendar' });
    else await system.fill('Email and calendar');
    await page.getByLabel(/details|describe/i).first().fill('Shared inbox stopped loading this morning.');
    await page.getByLabel(/business impact/i).fill('Scheduling staff cannot reply to clients.');
    const blocked = page.getByLabel(/blocked users|who is blocked/i);
    if (await blocked.count()) await blocked.first().fill('Two scheduling staff');
    await page.getByRole('button', { name: /send request|submit request/i }).click();
    await expect(page.getByRole('heading', { name: 'A mailbox is unavailable' })).toBeVisible();
    await expect(page).toHaveURL(/\/portal\/tickets\/EVX-/);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

    const { organization: secondOrg } = await staffAction({ action: 'create_organization', name: 'Forest Partners' });
    const { token: existingToken } = await staffAction({ action: 'invite_user', orgId: secondOrg.id, email: 'manager@cedar.example', name: 'Cedar manager', role: 'admin' });
    await page.goto(origin + '/portal/invite#token=' + existingToken);
    await expect(page.getByText('Join this workspace as manager@cedar.example.')).toBeVisible();
    await page.getByRole('button', { name: 'Accept invitation' }).click();
    await expect(page).toHaveURL(origin + '/portal');
    await expectPortalTitle(page, 'Overview', 'Forest Partners');
    await expect(page.getByText('A mailbox is unavailable', { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Open menu' }).click();
    const drawer = page.getByRole('dialog', { name: 'Workspace menu' });
    await expect(drawer.getByText('Forest Partners', { exact: true })).toBeVisible();
    await expect(drawer.getByRole('combobox')).toHaveCount(0);
    await expect(drawer.getByRole('button', { name: /^(Overview|Projects|Support|Account & plan)$/ })).toHaveCount(0);
    await expect(page.locator('.portal-mobile-nav')).toHaveCount(0);
    await expect(drawer.getByRole('button', { name: 'Report a project bug' })).toHaveCount(0);
    await drawer.getByRole('button', { name: 'Workspace & plan' }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Mobile workspace navigation' })).toBeVisible();
    await expect(page).toHaveURL(/\/portal\/account\/plan$/);
    await page.getByText('Switch workspace', { exact: true }).click();
    await page.getByRole('button', { name: 'Cedar Operations', exact: true }).click();
    await expect(page.getByText('A mailbox is unavailable', { exact: true })).toBeVisible();
  });
});

test('personal account settings work from a phone and are separate from the workspace plan', async ({ page, request }, testInfo) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await portalFixture(async ({ origin, token, password }) => {
    await page.goto(origin + '/portal/invite#token=' + token);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Accept invitation' }).click();
    await page.getByRole('button', { name: 'Open account', exact: true }).click();
    await expectPageReady();

    async function expectPageReady() {
      await expectPortalTitle(page, 'Account & plan', 'Baobab Trading');
      await expect(page.getByRole('heading', { name: 'Security', exact: true })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Personal', exact: true })).toHaveAttribute('aria-current', 'page');
    }

    for (const width of [320, 430, 1440]) {
      await page.setViewportSize({ width, height: 932 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      if (width === 430) await page.screenshot({ path: testInfo.outputPath('personal-account-430.png') });
    }
    await page.setViewportSize({ width: 430, height: 932 });
    await page.getByText('Edit profile', { exact: true }).click();
    await page.getByLabel('Display name').fill('Kelechi O.');
    await page.getByRole('button', { name: 'Save profile', exact: true }).click();
    await expect(page.getByText('Profile saved.', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kelechi O.', exact: true })).toBeVisible();

    await page.getByText('Email preferences', { exact: true }).click();
    await page.getByRole('checkbox', { name: /Support replies/ }).uncheck();
    await page.getByRole('button', { name: 'Save preferences', exact: true }).click();
    await expect(page.getByText('Email preferences saved.', { exact: true })).toBeVisible();

    const secondaryLogin = await request.post(origin + '/api/portal/login', { data: { email: 'owner@example.org', password } });
    expect(secondaryLogin.ok()).toBe(true);
    await page.reload();
    await page.getByText('Email preferences', { exact: true }).click();
    await expect(page.getByRole('checkbox', { name: /Support replies/ })).not.toBeChecked();
    await page.getByText('1 other active session', { exact: true }).click();
    await page.getByRole('button', { name: 'Sign out other sessions', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm sign-out', exact: true }).click();
    await expect(page.getByText('0 other active sessions', { exact: true })).toBeVisible();
    expect((await request.get(origin + '/api/portal/session')).status()).toBe(401);

    await page.getByText('Change password', { exact: true }).click();
    await page.getByLabel('Current password', { exact: true }).fill(password);
    await page.getByLabel('New password', { exact: true }).fill('Fresh portal password');
    await page.getByLabel('Confirm new password', { exact: true }).fill('Fresh portal password');
    await page.getByRole('button', { name: 'Update password', exact: true }).click();
    await expect(page.getByText('Password updated. Other sessions were signed out.', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: 'Workspace & plan', exact: true }).click();
    await expect(page).toHaveURL(origin + '/portal/account/plan');
    await expect(page.getByRole('region', { name: 'Workspace' })).toContainText('Baobab Trading');
    await page.getByRole('link', { name: 'Personal', exact: true }).click();
    await expectPageReady();
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Sign in to Evolve', exact: true })).toBeVisible();
  });
});
