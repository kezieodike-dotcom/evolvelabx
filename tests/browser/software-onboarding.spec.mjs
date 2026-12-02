import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../server/app.mjs';

test('an organisation can submit a software brief and follow it from onboarding to handover', async ({ browser }) => {
  const adminToken = randomUUID();
  const { app, db } = createApp({ database: ':memory:', adminToken, cloudflare: {}, production: false, softwareRequests: true });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const previousOrigin = process.env.APP_URL;
  process.env.APP_URL = origin;
  const applicant = await browser.newContext({ viewport: { width: 430, height: 932 } });
  const staffSession = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  applicant.setDefaultTimeout(10_000);
  staffSession.setDefaultTimeout(10_000);

  try {
    const page = await applicant.newPage();
    await page.goto(origin + '/portal');
    await page.getByRole('link', { name: 'Start a software project' }).click();
    await page.getByLabel('Work email').fill('owner@example.test');
    await page.getByRole('button', { name: 'Send me a link' }).click();
    await page.getByRole('link', { name: 'Open local email preview' }).click();
    await page.getByLabel('Full name').fill('Ife Business Owner');
    const password = randomUUID() + '-client';
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Save password', exact: true }).click();
    await page.getByLabel('Organisation', { exact: true }).fill('Baobab Logistics');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'What do you want to build?' })).toBeVisible();
    const requestUrl = page.url();
    await page.getByLabel('Working title').fill('Fleet and inventory platform');
    await page.getByLabel('What should it solve?').fill('Our logistics team reconciles stock and vehicle runs manually.');
    await page.getByLabel('Who will use it?').fill('Fleet managers and warehouse teams');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Timing and priorities' })).toBeVisible();
    const secondDevice = await browser.newContext({ viewport: { width: 360, height: 780 } });
    secondDevice.setDefaultTimeout(10_000);
    try {
      const resumed = await secondDevice.newPage();
      await resumed.goto(requestUrl);
      await resumed.getByLabel('Work email').fill('owner@example.test');
      await resumed.getByLabel('Password', { exact: true }).fill(password);
      await resumed.getByRole('button', { name: 'Open workspace' }).click();
      await expect(resumed.getByRole('heading', { name: 'Timing and priorities' })).toBeVisible();
    } finally { await secondDevice.close(); }
    await page.getByLabel('What should improve first?').fill('Automatic reconciliation and a single stock view.');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByRole('checkbox', { name: /I acknowledge/ }).check();
    await page.getByRole('button', { name: 'Submit brief' }).click();
    await expect(page.getByText('Submitted', { exact: true })).toBeVisible();
    await expect(page.getByText(/EVX-B-/).first()).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(430);

    const staff = await staffSession.newPage();
    await staff.goto(origin + '/admin');
    await staff.getByLabel('Staff token', { exact: true }).fill(adminToken);
    await staff.getByRole('button', { name: 'Sign in', exact: true }).click();
    await staff.getByRole('button', { name: 'Enquiries', exact: true }).click();
    await staff.getByRole('button', { name: 'Software requests', exact: true }).click();
    await staff.getByRole('button', { name: /Fleet and inventory platform/ }).click();
    await staff.getByLabel('Owner or team').fill('Evolve Commercial');
    await staff.getByRole('button', { name: 'Assign or schedule follow-up' }).click();
    await expect(staff.getByText('Software request updated.')).toBeVisible();
    await staff.getByLabel('Request action', { exact: true }).selectOption('ask');
    await staff.getByLabel('Message to the client').fill('Which system do you use today?');
    await staff.getByRole('button', { name: 'Ask for more information' }).click();
    await expect(staff.getByText('Needs your input', { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByText('Which system do you use today?')).toBeVisible();
    await page.getByRole('button', { name: 'Reply to Evolve' }).click();
    await page.getByLabel('Your reply').fill('We use a shared workbook.');
    await page.getByRole('button', { name: 'Send to Evolve' }).click();
    await expect(page.getByText('We use a shared workbook.')).toBeVisible();

    await staff.getByRole('button', { name: 'Reload software requests' }).click();
    await expect(staff.getByText('Under review', { exact: true })).toBeVisible();
    await staff.getByRole('button', { name: 'Prepare proposal', exact: true }).click();
    await staff.getByLabel('Scope and deliverables').fill('Fleet tracking and inventory exports');
    await staff.getByLabel('Estimated timing').fill('Six weeks, subject to kickoff');
    await staff.getByLabel('Commercial terms or approved reference').fill('Shared proposal EVX-2026');
    await staff.getByRole('button', { name: 'Publish a proposal' }).click();
    await expect(staff.getByText('Proposal ready', { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByText('Fleet tracking and inventory exports', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'I’d like to proceed' }).click();
    const proposalPanel = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Build proposal' }) });
    await proposalPanel.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(page.getByRole('button', { name: 'I’d like to proceed' })).toBeFocused();
    await page.getByRole('button', { name: 'I’d like to proceed' }).click();
    await proposalPanel.getByRole('button', { name: 'Confirm intent to proceed' }).click();
    await expect(page.getByText('Preparing kickoff', { exact: true })).toBeVisible();
    await staff.getByRole('button', { name: 'Reload software requests' }).click();
    await expect(staff.getByText('Preparing kickoff', { exact: true })).toBeVisible();
    await staff.getByRole('button', { name: 'Prepare kickoff', exact: true }).click();
    await staff.getByLabel('Signed agreement reference').fill('SIGNED-2026');
    await staff.getByLabel('Delivery lead', { exact: true }).fill('Evolve Delivery');
    await staff.getByRole('checkbox', { name: /I have confirmed the signed agreement/ }).check();
    await staff.getByRole('button', { name: 'Start the project' }).click();
    await expect(staff.getByRole('button', { name: 'Open client project', exact: true })).toBeVisible();

    await page.reload();
    await page.getByRole('button', { name: 'Open project', exact: true }).click();
    await expect(page).toHaveURL(/\/portal\/projects\/[\w-]+\?workspace=[\w-]+$/);
    await expect(page.getByRole('heading', { name: 'Fleet and inventory platform' })).toBeVisible();
    const logisticsWorkspace = new URL(page.url()).searchParams.get('workspace');
    await expect(page.getByText('0 of 1 milestones complete')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Discovery', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Open menu' }).click();
    const menu = page.getByRole('dialog', { name: 'Workspace menu' });
    await expect(menu.getByText('Baobab Logistics', { exact: true })).toBeVisible();
    await expect(menu.getByRole('combobox')).toHaveCount(0);
    await menu.getByRole('button', { name: 'Close menu' }).click();

    await staff.getByRole('button', { name: 'Open client project', exact: true }).click();
    await staff.getByText('Delivery status and handover', { exact: true }).click();
    const projectStatus = staff.getByRole('combobox', { name: 'Project status', exact: true });
    await projectStatus.selectOption('Paused');
    await staff.getByLabel('Reason for a pause or delay').fill('Waiting for a trial export.');
    await staff.getByLabel('What happens next').fill('Evolve will validate the export.');
    await staff.getByLabel('Next promised update').fill('2027-01-05');
    await staff.getByRole('button', { name: 'Save delivery details' }).click();
    await expect(staff.getByText('Delivery details published.')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Project paused' })).toBeVisible();
    await expect(page.getByText('Evolve will validate the export.')).toBeVisible();
    await expect(page.getByText(/Next update expected/)).toBeVisible();

    await staff.locator('summary').filter({ hasText: /^Discovery/ }).click();
    await staff.getByLabel('Version', { exact: true }).fill('v1');
    await staff.getByLabel('What the client should review').fill('Check the scope and sample export.');
    await staff.getByRole('button', { name: 'Send for review' }).click();
    await expect(staff.getByText('Deliverable sent for review.')).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Accept deliverable' }).click();
    await expect(page.getByText('1 of 1 milestones complete')).toBeVisible();

    await projectStatus.selectOption('Completed');
    await staff.getByLabel('What shipped and who owns it').fill('Fleet and inventory tools are live. Baobab owns operations.');
    await staff.getByLabel('Approved handover documentation link').fill('https://docs.example.org/handbook');
    await staff.getByLabel('Warranty terms or support route').fill('Report defects through the project issue form during warranty.');
    await staff.getByRole('button', { name: 'Save delivery details' }).click();
    await expect(staff.locator('summary').filter({ hasText: 'Fleet and inventory platform' })).toContainText('Completed');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Launch and handover' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open handover documentation' })).toHaveAttribute('href', 'https://docs.example.org/handbook');
    await expect(page.getByRole('button', { name: 'Report a project issue' })).toBeVisible();

    const staffAction = async data => {
      const response = await staff.request.post(origin + '/api/admin/portal/actions', {
        headers: { Authorization: 'Bearer ' + adminToken }, data,
      });
      expect(response.ok()).toBe(true);
      return response.json();
    };
    const { organization } = await staffAction({ action: 'create_organization', name: 'Second workspace' });
    const { token } = await staffAction({ action: 'invite_user', orgId: organization.id, email: 'owner@example.test', name: 'Ife Business Owner', role: 'admin' });
    await page.goto(origin + '/portal/invite#token=' + token);
    await page.getByRole('button', { name: 'Accept invitation', exact: true }).click();
    const mobileNavigation = page.getByRole('navigation', { name: 'Mobile workspace navigation' });
    await mobileNavigation.getByRole('button', { name: 'Account' }).click();
    await page.getByRole('link', { name: 'Workspace & plan' }).click();
    await page.getByText('Switch workspace', { exact: true }).click();
    await page.getByRole('button', { name: 'Baobab Logistics', exact: true }).click();
    await mobileNavigation.getByRole('button', { name: 'Projects' }).click();
    await page.getByRole('button', { name: 'Start a software project', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'About your organisation' })).toBeVisible();
    await expect(page.getByRole('combobox')).toHaveValue(logisticsWorkspace);
  } finally {
    await applicant.close();
    await staffSession.close();
    await new Promise(resolve => server.close(resolve));
    db.close();
    if (previousOrigin === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = previousOrigin;
  }
});
