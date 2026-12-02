import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.mjs';
import sharp from 'sharp';
import { catalog } from '../shared/metadata.mjs';

test('public HTML includes complete, absolute sharing metadata before JavaScript runs', async () => {
  const previous = process.env.APP_URL;
  process.env.APP_URL = 'https://evolvelabx.example';
  const { app, db } = createApp({ database: ':memory:', adminToken: 'metadata-test-only' });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    for (const route of Object.keys(catalog).filter(path => !['/admin', '/privacy', '/terms'].includes(path))) {
      const response = await fetch(base + route);
      assert.equal(response.status, 200);
      const html = await response.text();
      const isArticle = route.startsWith('/blog/');
      const expectedImageDirectory = isArticle ? '/media/blog/' : '/social/';
      assert.match(html, /property="og:image" content="https:\/\/evolvelabx\.example\/[^" ]+\.jpg"/);
      assert.match(html, /property="og:image:width" content="1200"/);
      assert.match(html, /property="og:image:height" content="630"/);
      assert.match(html, /property="og:image:alt"/);
      const imageUrl = html.match(/property="og:image" content="([^"]+)"/)[1];
      assert.ok(new URL(imageUrl).pathname.startsWith(expectedImageDirectory), route);
      if (isArticle) {
        assert.match(html, /property="og:type" content="article"/);
        assert.match(html, /"@type":"BlogPosting"/);
        assert.match(html, /<article><h1>/);
      }
      const imageResponse = await fetch(base + new URL(imageUrl).pathname);
      assert.equal(imageResponse.status, 200, `${route} sharing image is served`);
      assert.match(imageResponse.headers.get('content-type'), /image\/jpeg/);
      const image = await sharp(Buffer.from(await imageResponse.arrayBuffer())).metadata();
      assert.equal(image.width, 1200); assert.equal(image.height, 630);
      assert.ok(html.includes(`name="twitter:image" content="${imageUrl}"`));
      assert.match(html, /name="twitter:title"/);
      assert.match(html, /name="twitter:description"/);
      assert.match(html, /property="og:url" content="https:\/\/evolvelabx\.example/);
      assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
      assert.equal((html.match(/<title[ >]/g) || []).length, 1);
      const description = html.match(/name="description" content="([^"]+)"/)[1];
      assert.notEqual(description, 'We advise, build, automate and enable. Technology consulting, software engineering, AI automation and training for your business.');
    }
    for (const route of ['/admin', '/missing', '/privacy', '/terms']) {
      const response = await fetch(base + route);
      assert.equal(response.headers.get('x-robots-tag'), 'noindex');
      assert.match(await response.text(), /name="robots" content="noindex/);
    }
    db.prepare('INSERT INTO content(slug,kind,title,summary,body,status,updated_at) VALUES(?,?,?,?,?,?,?)').run('new-guide', 'solution', 'A "quoted" <guide>', 'An & honest guide.', 'Public body.', 'published', new Date().toISOString());
    const guide = await (await fetch(base + '/solutions/new-guide')).text();
    assert.match(guide, /A &quot;quoted&quot; &lt;guide&gt;/);
    assert.match(guide, /An &amp; honest guide\./);
    assert.match(guide, /property="og:type" content="website"/);
    assert.equal((await fetch(base + '/solutions/new-guide/extra')).status, 404);
    db.prepare("UPDATE content SET status='archived' WHERE slug='new-guide'").run();
    assert.equal((await fetch(base + '/solutions/new-guide')).status, 404);
    db.prepare('INSERT INTO content(slug,kind,title,summary,body,status,updated_at) VALUES(?,?,?,?,?,?,?)').run('retired-guide', 'insight', 'An old insight', 'Old summary', 'Old body', 'published', new Date().toISOString());
    db.prepare('INSERT INTO content(slug,kind,title,summary,body,status,updated_at) VALUES(?,?,?,?,?,?,?)').run('old-project', 'work', 'Old project', 'Old summary', 'Old body', 'published', new Date().toISOString());
    for (const route of ['/insights', '/insights/retired-guide', '/insights.html', '/work', '/work/connected-hospitality', '/work/old-project', '/work.html']) {
      const response = await fetch(base + route);
      assert.equal(response.status, 404);
      assert.equal(response.headers.get('x-robots-tag'), 'noindex');
    }
    assert.doesNotMatch(await (await fetch(base + '/api/content')).text(), /retired-guide|old-project/);
    db.prepare('INSERT INTO content(slug,kind,title,summary,body,status,updated_at) VALUES(?,?,?,?,?,?,?)').run('app-hotel', 'app', 'Retired hotel app', 'An old listing.', '', 'published', new Date().toISOString());
    assert.equal((await fetch(base + '/apps/hotel')).status, 404);
    assert.doesNotMatch(await (await fetch(base + '/api/content')).text(), /app-hotel/);
    assert.doesNotMatch(await (await fetch(base + '/sitemap.xml')).text(), /\/(insights|contact|work)[</]/);
    const contact = await fetch(base + '/contact?utm_campaign=example', { redirect: 'manual' });
    assert.equal(contact.status, 308);
    assert.equal(contact.headers.get('location'), '/about?utm_campaign=example');
    db.prepare('INSERT INTO content(slug,kind,title,summary,body,status,updated_at) VALUES(?,?,?,?,?,?,?)').run('consulting', 'service', 'Archived consulting', 'Removed.', 'Not public.', 'archived', new Date().toISOString());
    const legacy = await fetch(base + '/services/consulting.html?utm_campaign=test', { redirect: 'manual' });
    assert.equal(legacy.status, 308);
    assert.equal(legacy.headers.get('location'), '/services/consulting?utm_campaign=test');
    assert.equal((await fetch(base + '/services/consulting.html')).status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve)); db.close();
    if (previous === undefined) delete process.env.APP_URL; else process.env.APP_URL = previous;
  }
});
