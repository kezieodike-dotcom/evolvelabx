import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { createApp } from '../../server/app.mjs';

test('staff publish a homepage change, confirm a consultation and hand it to delivery', async ({ page, context }) => {
  page.setDefaultTimeout(10_000);
  const token = randomUUID();
  const { app, db } = createApp({ database: ':memory:', adminToken: token, production: false, cloudflare: {} });
  const server = app.listen(0,'127.0.0.1');
  await new Promise(resolve => server.once('listening',resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const prev = process.env.APP_URL;
  process.env.APP_URL = origin;
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  async function navigate(label) {
    await page.getByRole('button',{name:'Toggle navigation'}).click();
    await page.getByRole('dialog').getByRole('button',{name:label,exact:true}).click();
  }
  try {
    const result = await fetch(origin+'/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
      name:'Ada Example',company:'Studio Example',email:'ada@example.org',country:'Nigeria',interest:'software',intent:'proposal',
      project:'Studio catalogue',message:'We need a catalogue for the studio.',date:'2099-03-12',time:'14:00',timezone:'Africa/Lagos',
      source:'/projects',consent:true,requestId:randomUUID(),
    })});
    expect(result.status).toBe(201);
    await page.setViewportSize({width:390,height:844});
    await page.goto(origin+'/admin');
    await page.getByLabel('Staff token',{exact:true}).fill(token);
    await page.getByRole('button',{name:'Sign in',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible();
    await expect(page.getByRole('group',{name:'Dashboard stats'}).getByRole('button',{name:/Open enquiries 1/})).toBeVisible();
    await page.getByRole('heading',{name:'Meetings to confirm'}).locator('..').locator('..').getByRole('button',{name:/Studio Example/}).click();
    const enquiryStats = page.getByRole('group',{name:'Enquiry stats and filters'});
    await enquiryStats.getByRole('button',{name:/Closed 0/}).click();
    await expect(page.getByText('No matching enquiries.')).toBeVisible();
    await enquiryStats.getByRole('button',{name:/New 1/}).click();
    await expect(page.getByRole('button',{name:/Studio Example/})).toBeVisible();
    await enquiryStats.getByRole('button',{name:/Open 1/}).click();
    await page.getByLabel('Meeting decision').selectOption('confirmed');
    await page.getByRole('combobox',{name:/^Stage\b/}).selectOption('qualified');
    await page.getByLabel('Conversation or internal note').fill('Scope agreed by phone.');
    await page.getByLabel('I replied to the customer').check();
    await page.getByRole('button',{name:'Save follow-up'}).click();
    await expect(page.getByText('Enquiry updated.')).toBeVisible();
    await page.getByRole('button',{name:'Compose customer email'}).click();
    await expect(page.getByRole('heading',{name:'Compose email'})).toBeVisible();
    await expect(page.getByRole('textbox',{name:'Message',exact:true})).toHaveValue(/confirmed/);
    await page.getByRole('button',{name:'Save draft'}).click();
    await expect(page.getByText('Draft saved.',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'All messages'}).click();
    const emailStats = page.getByRole('group',{name:'Email stats and filters'});
    await emailStats.getByRole('button',{name:/Failed 0/}).click();
    await expect(page.getByRole('heading',{name:'No matching messages'})).toBeVisible();
    await emailStats.getByRole('button',{name:/Drafts 1/}).click();
    await page.getByRole('button',{name:/Evolvelabx · EVX-/}).click();
    await page.getByRole('button',{name:/Open enquiry EVX-/}).click();
    await expect(page.getByRole('heading',{name:'Conversation history'})).toBeVisible();
    await page.getByRole('button',{name:'Create client project'}).click();
    await page.getByRole('button',{name:'Create private project'}).click();
    await expect(page.getByRole('heading',{name:'Clients',exact:true})).toBeVisible();
    await expect(page.locator('details[open] > summary').filter({hasText:'Studio catalogue'})).toBeVisible();
    await expect(page.getByRole('link',{name:'Open client portal'})).toHaveCount(0);
    await expect(page.getByRole('textbox',{name:'Project name'})).toBeHidden();
    const clientStats = page.getByRole('navigation',{name:'Client operations'});
    await expect(clientStats.getByRole('button',{name:'Projects',exact:true})).toHaveAccessibleDescription('1');
    await page.getByRole('button',{name:'New project',exact:true}).click();
    const projectDialog = page.getByRole('dialog',{name:'New project'});
    await expect(projectDialog.getByLabel('Project name')).toBeFocused();
    await projectDialog.getByLabel('Project name').fill('Studio rollout');
    await projectDialog.getByLabel('Delivery lead').fill('Ada');
    await projectDialog.getByRole('button',{name:'Create project'}).click();
    await expect(projectDialog).toBeHidden();
    await expect(clientStats.getByRole('button',{name:'Projects',exact:true})).toHaveAccessibleDescription('2');
    await expect(page.locator('summary').filter({hasText:'Studio rollout'})).toBeVisible();
    await clientStats.getByRole('button',{name:'Support',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Support queue'})).toBeVisible();
    await page.getByRole('button',{name:'New organisation',exact:true}).click();
    const organisationDialog = page.getByRole('dialog',{name:'New organisation'});
    await organisationDialog.getByLabel('Organisation name').fill('North Studio');
    await organisationDialog.getByRole('button',{name:'Create organisation'}).click();
    await expect(organisationDialog).toBeHidden();
    await expect(page.getByLabel('Client organisation').locator('option:checked')).toHaveText('North Studio');
    await expect(page.getByText('No projects for this organisation yet.')).toBeVisible();
    await navigate('Analytics');
    await page.getByRole('group',{name:'Analytics stats'}).getByRole('button',{name:/Forms opened/}).click();
    await expect(page.getByRole('heading',{name:'Forms opened by path'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Enquiries by service'})).toBeVisible();
    await expect(page.getByRole('row',{name:'software 1 1 1'})).toBeVisible();
    await navigate('Website');
    const websiteStats = page.getByRole('group',{name:'Website stats and filters'});
    await websiteStats.getByRole('button',{name:/Drafts 0/}).click();
    await expect(page.getByText('No matching content.')).toBeVisible();
    await websiteStats.getByRole('button',{name:/All entries/}).click();
    await page.getByRole('region',{name:'Main website pages'}).getByRole('button',{name:/^Home/}).click();
    await page.getByLabel('Headline').fill('Studio launch');
    await page.getByRole('combobox',{name:'Status',exact:true}).selectOption('published');
    await page.getByRole('button',{name:'Publish changes'}).click();
    await expect(page.getByText('Content published.',{exact:true})).toBeVisible();
    const publicPage = await context.newPage();
    await publicPage.goto(origin);
    await expect(publicPage.getByRole('heading',{level:1,name:'Studio launch'})).toBeVisible();
    await navigate('Settings');
    await page.getByRole('group',{name:'Staff access stats and filters'}).getByRole('button',{name:/Disabled 0/}).click();
    await expect(page.getByText('No accounts with this access.')).toBeVisible();
    await expect(page.getByText('page-home',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:/Notifications.*unread/}).click();
    const notificationStats = page.getByRole('group',{name:'Recent notification stats and filters'});
    await notificationStats.getByRole('button',{name:/^Read 0/}).click();
    await expect(page.getByText('No recent read notifications.')).toBeVisible();
    for (const width of [320,467,1024]) {
      await page.setViewportSize({width,height:844});
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
    expect(failures).toEqual([]);
  } finally {
    if (prev === undefined) delete process.env.APP_URL; else process.env.APP_URL = prev;
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve)); db.close();
  }
});
