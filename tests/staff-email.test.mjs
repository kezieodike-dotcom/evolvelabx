import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createApp } from '../server/app.mjs';

async function fixture(t, adapter) {
  const { app, db, deliverStaffEmail } = createApp({
    database: ':memory:', production:false, cloudflare:{}, adminToken:'admin-fixture', editorToken:'editor-fixture',
    portalNotifications:adapter,
  });
  const server = app.listen(0,'127.0.0.1');
  await new Promise(resolve => server.once('listening',resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); db.close(); });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const api = (path,body,token='admin-fixture') => fetch(origin + '/api/admin/' + path,{
    method:body ? 'POST':'GET', headers:{Authorization:'Bearer ' + token,'Content-Type':'application/json'},
    body:body ? JSON.stringify(body):undefined,
  });
  return { api,db,deliverStaffEmail };
}
const draft = { action:'save',version:0,recipient:'buyer@example.org',subject:'Project update',body:'Hello, here is your update.' };

test('drafts persist without delivery configuration and staff email is administrator-only', async t => {
  const {api,deliverStaffEmail} = await fixture(t,{destination:''});
  const path = 'email/' + randomUUID();
  assert.equal((await api(path,draft,'editor-fixture')).status,403);
  assert.equal((await api(path,draft)).status,200);
  assert.equal((await (await api(path)).json()).body,draft.body);
  assert.equal((await api(path,{...draft,version:1,action:'send'})).status,409);
  assert.equal((await api(path,{...draft,subject:'Stale edit'})).status,409);
  await deliverStaffEmail();
  const box = await (await api('email')).json();
  assert.equal(box.deliveryEnabled,false);
  assert.equal(box.messages[0].status,'draft');
  assert.equal(box.messages[0].body,undefined);
});

test('staff handoff retries with one key, records the linked reply once, and recognises duplicate sends', async t => {
  let clock = Date.now();
  const calls = [];
  const {api,db,deliverStaffEmail} = await fixture(t,{destination:'https://adapter.example.org',now:()=>clock,request:async (_,opts) => {
    calls.push([opts.headers['Idempotency-Key'],JSON.parse(opts.body)]);
    return new Response(null,{ status:calls.length === 1 ? 503 : 202 });
  }});
  db.prepare("INSERT INTO leads(id,payload,created_at) VALUES(?,?,?)").run('EVX-test',JSON.stringify({ email:draft.recipient }),new Date(clock).toISOString());
  const id = randomUUID();
  const path = 'email/' + id;
  const send = {...draft,action:'send',leadId:'EVX-test'};
  assert.equal((await api(path,{...send,recipient:'unrelated@example.org'})).status,400);
  assert.equal((await (await api(path,send)).json()).status,'pending');
  assert.equal((await api(path,send)).status,200);
  await Promise.all([deliverStaffEmail(),deliverStaffEmail()]);
  await deliverStaffEmail();
  assert.equal(calls.length,1);
  assert.equal(db.prepare('SELECT count(*) AS n FROM lead_history').get().n,0);
  clock += 31_000;
  await deliverStaffEmail();
  assert.deepEqual(calls,Array(2).fill([id,{to:draft.recipient,subject:draft.subject,text:draft.body}]));
  assert.equal((await (await api(path)).json()).status,'handedOff');
  assert.ok(db.prepare('SELECT first_reply FROM lead_work').get().first_reply);
  assert.equal(db.prepare('SELECT count(*) AS n FROM lead_history').get().n,1);
  assert.equal((await api(path,send)).status,200);
  await deliverStaffEmail();
  assert.equal(calls.length,2);
});

test('failed messages can be retried and event ranges exclude older traffic', async t => {
  let response = 422;
  const {api,db,deliverStaffEmail} = await fixture(t,{destination:'https://adapter.example.org',request:async () => new Response(null,{status:response})});
  const path = 'email/' + randomUUID();
  await api(path,{...draft,action:'send'});
  await deliverStaffEmail();
  const failed = await (await api(path)).json();
  assert.equal(failed.status,'failed');
  assert.equal((await api(path,{action:'retry',version:failed.version})).status,200);
  response = 202;
  await deliverStaffEmail();
  assert.equal((await (await api(path)).json()).status,'handedOff');
  for (const days of [1,15,100]) db.prepare('INSERT INTO events(name,path,campaign,created_at) VALUES(?,?,?,?)')
    .run('page_view','/','',new Date(Date.now()-days*86400000).toISOString());
  assert.equal((await (await api('events?days=7')).json())[0].count,1);
  assert.equal((await (await api('events?days=30')).json())[0].count,2);
  assert.equal((await (await api('events')).json())[0].count,3);
  assert.equal((await api('events?days=-1')).status,400);
});
