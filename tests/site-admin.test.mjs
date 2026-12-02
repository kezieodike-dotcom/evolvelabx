import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../server/app.mjs';

async function start(t) {
  const { app, db } = createApp({
    database: ':memory:', production: false, cloudflare: {}, adminToken: 'test-admin', editorToken: 'test-editor',
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
  });
  return (path, { token, body } = {}) => fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && { 'Content-Type': 'application/json' }) },
    ...(body && { body: JSON.stringify(body) }),
  });
}

test('website collections publish through staff content with reserved project and app identities', async t => {
  const request = await start(t);
  const save = (body, token = 'test-admin') => request('/api/admin/content', { token, body });
  const live = async () => (await request('/api/content')).json();
  const article = { slug: 'blog-test', kind: 'blog', title: 'A new guide', summary: 'The guide summary', body: 'First paragraph', status: 'draft' };
  assert.equal((await save(article, 'test-editor')).status, 201);
  assert.equal((await live()).length, 0);
  assert.equal((await request('/blog/blog-test')).status, 404);
  assert.equal((await save({ ...article, status: 'published' }, 'test-editor')).status, 403);
  assert.equal((await save({ ...article, status: 'published' })).status, 201);
  assert.equal((await live())[0].title, article.title);

  const postPage = await request('/blog/blog-test');
  assert.equal(postPage.status, 200);
  const postHtml = await postPage.text();
  assert.match(postHtml, /<h1>A new guide<\/h1>/);
  assert.match(postHtml, /<p>First paragraph<\/p>/);
  assert.match(postHtml, /"@type":"BlogPosting"/);
  assert.match(await (await request('/sitemap.xml')).text(), /\/blog\/blog-test</);
  assert.match(await (await request('/blog')).text(), /href="\/blog\/blog-test"/);
  assert.equal((await save({ ...article, status: 'archived' })).status, 201);
  assert.equal((await request('/blog/blog-test')).status, 404);
  assert.doesNotMatch(await (await request('/sitemap.xml')).text(), /\/blog\/blog-test</);

  const project = { slug: 'project-hotel', kind: 'project', title: 'Updated hotel projects', summary: 'Project summary', body: 'Booking pages\nStaff dashboard\nConnected tools', status: 'published' };
  assert.equal((await save({ ...project, slug: 'project-unknown' })).status, 409);
  assert.equal((await save({ ...project, kind: 'service' })).status, 409);
  assert.equal((await save({ ...project, body: 'Missing the other project fields' })).status, 400);
  assert.equal((await save(project)).status, 201);
  const liveProject = await request('/projects/hotel');
  assert.equal(liveProject.status, 200);
  assert.match(await liveProject.text(), /Updated hotel projects/);
  assert.equal((await save({ ...project, status: 'archived' })).status, 201);
  assert.equal((await request('/projects/hotel')).status, 404);
  assert.doesNotMatch(await (await request('/sitemap.xml')).text(), /\/projects\/hotel</);
  assert.doesNotMatch(await (await request('/sitemap')).text(), /href="\/projects\/hotel"/);
  assert.deepEqual((await live()).find(item => item.slug === project.slug), { slug: project.slug, kind: project.kind, status: 'archived' });

  const app = { slug: 'app-banking', kind: 'app', title: 'Mobile banking app', summary: 'Updated app summary', status: 'published' };
  assert.equal((await save({ ...app, slug: 'app-hotel' })).status, 409);
  assert.equal((await save(app)).status, 201);
  assert.match((await live()).find(item => item.slug === app.slug).summary, /Updated app summary/);
  const liveApp = await request('/apps/banking');
  assert.equal(liveApp.status, 200);
  assert.match(await liveApp.text(), /<title data-site-meta>Mobile banking app/);
  assert.match(await (await request('/sitemap.xml')).text(), /\/apps\/banking<\/loc>/);
  assert.match(await (await request('/sitemap')).text(), /href="\/apps\/banking">Mobile banking app<\/a>/);
  assert.equal((await save({ ...app, status: 'archived' })).status, 201);
  assert.equal((await request('/apps/banking')).status, 404);
  assert.doesNotMatch(await (await request('/sitemap.xml')).text(), /\/apps\/banking<\/loc>/);
  assert.doesNotMatch(await (await request('/sitemap')).text(), /href="\/apps\/banking"/);
  assert.equal((await save({ ...app, status: 'draft' }, 'test-editor')).status, 403);
});

test('the content editor rejects stale saves and duplicate creations', async t => {
  const request = await start(t);
  const body = { slug: 'editor-version-check', kind: 'blog', title: 'Original draft', summary: 'A guide.', body: 'First paragraph', status: 'draft' };
  const save = changes => request('/api/admin/content', { token: 'test-admin', body: { ...body, ...changes } });

  const first = await save({ expected_updated_at: null });
  assert.equal(first.status, 201);
  const original = await first.json();
  const duplicate = await save({ title: 'Duplicate draft', expected_updated_at: null });
  assert.equal(duplicate.status, 409);
  assert.equal((await duplicate.json()).code, 'content_conflict');

  const changed = await save({ title: 'Saved by another editor', expected_updated_at: original.updated_at });
  assert.equal(changed.status, 201);
  const latest = await changed.json();
  assert.notEqual(latest.updated_at, original.updated_at);

  const stale = await save({ title: 'Stale changes', expected_updated_at: original.updated_at });
  assert.equal(stale.status, 409);
  const current = await (await request('/api/admin/content', { token: 'test-admin' })).json();
  assert.equal(current[0].title, latest.title);
  const history = await (await request('/api/admin/revisions/editor-version-check', { token: 'test-admin' })).json();
  assert.equal(history.length, 2);
});

test('website enquiries create one linked admin notification and read cursors preserve newer activity', async t => {
  const request = await start(t);
  const admin = { token: 'test-admin' };
  const inbox = '/api/admin/notifications';
  const body = {
    name: 'Website customer', company: 'Example company', country: 'Nigeria', email: 'example@example.org', interest: 'software',
    message: 'Please build a portal for our hotel.', project: 'Hotels and resorts', intent: 'proposal', source: '/projects/hotel',
    consent: true, requestId: 'example-lead-request',
  };
  const first = await request('/api/leads', { body });
  assert.equal(first.status, 201);
  const { id } = await first.json();
  const duplicate = await (await request('/api/leads', { body })).json();
  assert.equal(duplicate.id, id);
  const leads = await (await request('/api/admin/leads', admin)).json();
  assert.equal(leads[0].project, body.project);
  assert.equal((await request(inbox)).status, 401);
  assert.equal((await request(inbox, { token: 'test-editor' })).status, 403);
  assert.equal((await request('/api/admin/events', { token: 'test-editor' })).status, 403);
  const notices = await (await request(inbox, admin)).json();
  assert.equal(notices.unread, 1);
  assert.equal(notices.items[0].entity, id);
  assert.equal(notices.items[0].action, 'lead.created');
  assert.equal(notices.items[0].email, undefined);

  const second = await request('/api/leads', { body: { ...body, project: 'Another project', requestId: 'another-lead-request' } });
  assert.equal(second.status, 201);
  assert.equal((await request(inbox + '/read', { ...admin, body: { through: notices.items[0].id } })).status, 200);
  const next = await (await request(inbox, admin)).json();
  assert.equal(next.unread, 1);
  assert.equal(next.items[0].read, 0);
  assert.equal(next.items[1].read, 1);
  assert.equal((await request('/api/admin/events', admin)).status, 200);
});

test('staff decisions, logged replies and private project handoff persist across retries', async t => {
  const request = await start(t);
  const admin = { token: 'test-admin' };
  const post = (path,body) => request('/api/admin/' + path, { ...admin, body });
  const lead = await (await request('/api/leads', {body:{
    name:'Ada Example', email:'ada@example.org', company:'Studio', country:'Nigeria', interest:'software',
    date:'2099-01-12',time:'14:00',timezone:'Africa/Lagos',intent:'proposal',project:'Studio catalogue',
    message:'We would like to build a studio catalogue.',source:'/projects',consent:true,requestId:'studio-workflow',
  }})).json();
  const path = 'leads/' + lead.id;
  const edit = {owner:'Ada',status:'qualified',bookingStatus:'confirmed',followUp:'2099-01-13',note:'Agreed the brief.',contactLogged:true,version:0};
  const result = await post(path,edit);
  assert.equal(result.status,200);
  const updated = (await result.json()).lead;
  assert.equal(updated.version,1);
  assert.equal(updated.bookingStatus,'confirmed');
  assert.ok(updated.firstReply);
  assert.equal((await post(path,edit)).status,409);
  assert.equal((await post(path,{...edit,version:1,followUp:'2099-02-30'})).status,400);
  assert.equal((await request('/api/admin/'+path+'/history',{token:'test-editor'})).status,403);
  const handoff = { action:'convert_enquiry',leadId:lead.id,name:'Studio catalogue',organizationName:'Studio',summary:'Confirmed scope.' };
  const link = await (await post('portal/actions',handoff)).json();
  assert.ok(link.projectId);
  assert.deepEqual(await (await post('portal/actions',handoff)).json(),link);
  const workspace = await (await request('/api/admin/portal/workspace?orgId='+link.orgId,admin)).json();
  assert.equal(workspace.projects.length,1);
  assert.equal(workspace.projects[0].summary,'Confirmed scope.');
  const [closed] = await (await request('/api/admin/leads',admin)).json();
  assert.equal(closed.status,'closed');
  assert.equal(closed.projectId,link.projectId);
  assert.equal((await (await request('/api/admin/'+path+'/history',admin)).json()).length,2);
  assert.deepEqual(await (await request('/api/content')).json(),[]);
});

test('fixed website pages, registration links and project media round-trip through publication', async t => {
  const request = await start(t);
  const save = body => request('/api/admin/content',{ token:'test-admin',body });
  const home = {kind:'page',slug:'page-home',title:'Studio homepage',summary:'A homepage introduction.',body:'',status:'draft',fields:{ logos:[],featured:['hotel'] }};
  assert.equal((await save(home)).status,201);
  assert.deepEqual(await (await request('/api/content')).json(),[]);
  assert.equal((await save({...home,status:'archived'})).status,400);
  assert.equal((await save({...home,slug:'page-fake'})).status,409);
  assert.equal((await save({...home,status:'published'})).status,201);
  assert.deepEqual((await (await request('/api/content')).json())[0].fields,home.fields);
  const training = { kind:'training',slug:'studio-session',title:'Training',summary:'Studio training',body:'Agenda',status:'published',activity_date:'2099-01-12' };
  assert.equal((await save({...training,fields:{registration:'https://example.org/register'}})).status,201);
  assert.equal((await save({...training,fields:{registration:'javascript:alert(1)'}})).status,400);
  assert.equal((await save({...home,fields:{ featured:['unknown-project'] }})).status,400);
  const project = {kind:'project',slug:'project-hotel',title:'Hotel',summary:'Hotel catalogue',body:'Site\nStaff\nApps',status:'published'};
  assert.equal((await save({...project,fields:{caseStudy:'A real example',screenshots:['','','/media/project-previews/hotel/website.webp']}})).status,201);
});

test('free resources appear in the public library and sitemap only after publication', async t => {
  const request = await start(t);
  const slug = 'weekly-operations-checklist';
  const path = '/resources/' + slug;
  const starter = '/resources/founder-startup-checklist';
  const item = {
    kind: 'resource', slug, title: 'Weekly operations checklist',
    summary: 'Keep on top of weekly tasks.',
    body: '## Check your tools\n- Check your team inbox.\n- Treat <script>alert(1)</script> as text.',
    status: 'draft',
  };
  const save = (changes, token = 'test-admin') =>
    request('/api/admin/content', { token, body: { ...item, ...changes } });

  const library = async () => (await request('/resources')).text();
  const sitemap = async () => (await request('/sitemap.xml')).text();
  assert.match(await library(), /href="\/resources\/founder-startup-checklist"/);
  assert.equal((await request(starter)).status, 200);
  assert.equal((await save({}, 'test-editor')).status, 201);
  assert.equal((await request(path)).status, 404);
  assert.ok(!(await sitemap()).includes(path));
  assert.ok(!(await library()).includes(path));
  assert.equal((await save({ status: 'published' }, 'test-editor')).status, 403);
  assert.equal((await save({ status: 'published', summary: '' })).status, 400);
  assert.equal((await save({ status: 'published' })).status, 201);

  const response = await request(path);
  assert.equal(response.status, 200);
  const detail = await response.text();
  assert.match(detail, /<h1>Weekly operations checklist<\/h1>/);
  assert.match(detail, /<h2>Check your tools<\/h2><ul><li>Check your team inbox\.<\/li>/);
  assert.match(detail, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(detail, /download="weekly-operations-checklist.txt"/);
  assert.ok((await library()).includes(path));
  assert.ok((await sitemap()).includes(path));
  const feed = await (await request('/api/content')).json();
  assert.equal(feed.find(entry => entry.slug === slug).status, 'published');

  for (const archivedSlug of [slug, 'founder-startup-checklist']) {
    const archivedPath = '/resources/' + archivedSlug;
    assert.equal((await save({ slug: archivedSlug, status: 'archived' })).status, 201);
    assert.equal((await request(archivedPath)).status, 404);
    assert.ok(!(await sitemap()).includes(archivedPath));
    assert.ok(!(await library()).includes(archivedPath));
  }
});
