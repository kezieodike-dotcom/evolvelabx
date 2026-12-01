import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.mjs';

const cookie = response => response.headers.get('set-cookie')?.split(';', 1)[0] || '';

test('portal API scopes access and completes request, feature, delivery and plan flows', async t => {
  const { app, db } = createApp({ database: ':memory:', adminToken: 'portal-test-admin' });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); db.close(); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, { method = 'GET', body, session = '', staff = false, raw = false } = {}) => {
    const response = await fetch(origin + path, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(session ? { Cookie: session } : {}),
        ...(staff ? { Authorization: 'Bearer portal-test-admin' } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    if (raw) return { response, text: await response.text() };
    return { response, json: await response.json().catch(() => null), session: cookie(response) };
  };
  const staff = body => call('/api/admin/portal/actions', { method: 'POST', body, staff: true });
  const client = (body, session) => call('/api/portal/actions', { method: 'POST', body, session });
  const accept = (token, password, session = '') => call('/api/portal/invite/accept', { method: 'POST', body: { token, password }, session });

  const orgOne = await staff({ action: 'create_organization', name: 'Scoped client' });
  const orgTwo = await staff({ action: 'create_organization', name: 'Other client' });
  assert.equal(orgOne.response.status, 201);
  assert.equal(orgTwo.response.status, 201);
  const orgA = orgOne.json.organization.id;
  const orgB = orgTwo.json.organization.id;
  const aliceInvite = await staff({ action: 'invite_user', orgId: orgA, email: 'alice@client.example', name: 'Alice Admin', role: 'admin' });
  const bobInvite = await staff({ action: 'invite_user', orgId: orgA, email: 'bob@client.example', name: 'Bob Approver', role: 'member' });
  const alice = await accept(aliceInvite.json.token, 'AliceSecret!2026');
  const bob = await accept(bobInvite.json.token, 'BobSecret!2026');
  const charlieInvite = await staff({ action: 'invite_user', orgId: orgA, email: 'charlie@client.example', name: 'Charlie Member', role: 'member' });
  const charlie = await accept(charlieInvite.json.token, 'CharlieSecret!2026');
  assert.equal(alice.response.status, 201);
  assert.equal(bob.response.status, 201);
  let aliceSession = alice.session;
  const bobSession = bob.session;
  const charlieSession = charlie.session;
  const aliceId = alice.json.user.id;
  const bobId = bob.json.user.id;
  assert.ok(aliceSession && bobSession);

  const existingInvite = await staff({ action: 'invite_user', orgId: orgB, email: 'alice@client.example', name: 'Alice Admin', role: 'admin' });
  assert.equal((await accept(existingInvite.json.token, 'AttackerSecret!2026')).response.status, 403);
  const acceptedExisting = await call('/api/portal/invite/accept', { method: 'POST', body: { token: existingInvite.json.token }, session: aliceSession });
  assert.equal(acceptedExisting.response.status, 201);
  aliceSession = acceptedExisting.session || aliceSession;

  const projectResult = await staff({ action: 'create_project', orgId: orgA, name: 'Assigned delivery' });
  const privateProjectResult = await staff({ action: 'create_project', orgId: orgA, name: 'Private delivery' });
  const projectA = projectResult.json.project.id;
  const privateProject = privateProjectResult.json.project.id;
  assert.equal((await staff({ action: 'create_project', orgId: orgB, name: 'Other delivery' })).response.status, 201);
  assert.equal((await staff({ action: 'assign_project_member', orgId: orgA, projectId: projectA, userId: bobId, access: 'approver' })).response.status, 200);
  assert.equal((await client({ action: 'assign_project_member', orgId: orgA, projectId: projectA, userId: charlie.json.user.id, access: 'member' }, aliceSession)).response.status, 200);
  assert.equal((await client({ action: 'invite_user', orgId: orgA, role: 'admin', email: 'new-admin@client.example', name: 'Another admin' }, aliceSession)).response.status, 403);
  assert.equal((await client({ action: 'revoke_membership', orgId: orgA, userId: bobId }, charlieSession)).response.status, 403);
  const workspace = await call(`/api/portal/workspace?orgId=${orgA}`, { session: bobSession });
  assert.equal(workspace.response.status, 200);
  assert.deepEqual(workspace.json.projects.map(project => project.id), [projectA]);
  assert.equal((await call(`/api/portal/workspace?orgId=${orgB}`, { session: bobSession })).response.status, 403);
  assert.equal((await client({ action: 'request_feature', orgId: orgA, projectId: privateProject, title: 'Hidden idea', description: 'No access.' }, bobSession)).response.status, 403);

  assert.equal((await staff({
    action: 'set_service_plan', orgId: orgA, planName: 'Priority support', coverageStart: '2026-01-01', coverageEnd: '2027-12-31',
    includedHours: 20, includedVisits: 3, primaryOwner: 'Nina Support', backupContact: 'backup@evolve.example',
    calendar: { timezone: 'Africa/Lagos', opensAt: '00:00', closesAt: '23:59', workingDays: [0, 1, 2, 3, 4, 5, 6], holidays: [], responseMinutes: { normal: 240, high: 120, critical: 30 } },
  })).response.status, 200);
  const activePlan = (await call(`/api/portal/workspace?orgId=${orgA}`, { session: aliceSession })).json.servicePlan;
  assert.equal(activePlan.planName, 'Priority support');
  assert.equal(activePlan.includedHours, 20);
  assert.equal(activePlan.active, true);
  assert.equal(activePlan.monthlyReport.responseCompliance, null);
  const ticketBody = { action: 'create_bug', orgId: orgA, projectId: projectA, title: 'Broken workflow', affectedFeature: 'Review screen', steps: 'Open a draft and select Review.', description: 'Stops at review.', impact: 'Team blocked.', priority: 'critical', idempotencyKey: 'ticket-key', sourceReceiptId: 'email-001', channel: 'email' };
  const ticket = await client(ticketBody, bobSession);
  assert.equal(ticket.response.status, 201);
  assert.equal(ticket.json.ticket.assignee, 'Nina Support');
  assert.ok(ticket.json.ticket.responseDueAt);
  const duplicateTicket = await client({ ...ticketBody, title: 'Changed title' }, bobSession);
  assert.equal(duplicateTicket.response.status, 200);
  assert.equal(duplicateTicket.json.ticket.id, ticket.json.ticket.id);
  const otherActorTicket = await client(ticketBody, aliceSession);
  assert.equal(otherActorTicket.response.status, 201);
  assert.notEqual(otherActorTicket.json.ticket.id, ticket.json.ticket.id);
  const projectSummary = await call(`/api/portal/workspace?orgId=${orgA}`, { session: charlieSession });
  const summaryTicket = projectSummary.json.tickets.find(item => item.id === ticket.json.ticket.id);
  assert.equal(summaryTicket.status, 'Received');
  assert.equal(Object.hasOwn(summaryTicket, 'description'), false);
  assert.equal(Object.hasOwn(summaryTicket, 'impact'), false);
  assert.equal(Object.hasOwn(summaryTicket, 'internalId'), false);
  assert.equal(Object.hasOwn(summaryTicket, 'messages'), false);
  assert.equal(Object.hasOwn(summaryTicket, 'steps'), false);
  const ticketId = ticket.json.ticket.id;
  const fullTicket = (await call('/api/portal/workspace?orgId=' + orgA, { session: bobSession })).json.tickets.find(item => item.id === ticketId);
  assert.equal(fullTicket.affectedFeature, 'Review screen');
  assert.equal(fullTicket.channel, 'web');
  assert.equal(fullTicket.sourceReceiptId, null);
  assert.equal((await client({ action: 'reply_ticket', orgId: orgA, ticketId, body: 'More context.' }, bobSession)).response.status, 201);
  assert.equal((await staff({ action: 'resolve_ticket', orgId: orgA, ticketId, resolutionSummary: 'Fixed.' })).response.status, 200);
  assert.equal((await client({ action: 'verify_ticket', orgId: orgA, ticketId }, bobSession)).response.status, 200);
  assert.equal((await client({ action: 'reply_ticket', orgId: orgA, ticketId, message: 'After closure.' }, bobSession)).response.status, 409);
  assert.equal((await client({ action: 'reopen_ticket', orgId: orgA, ticketId }, bobSession)).response.status, 400);
  assert.equal((await client({ action: 'reopen_ticket', orgId: orgA, ticketId, message: 'The latest export is still blank.' }, bobSession)).response.status, 200);
  assert.equal((await client({ action: 'reply_ticket', orgId: orgA, ticketId, message: 'It is back.' }, bobSession)).response.status, 201);

  const featureBody = { action: 'request_feature', orgId: orgA, projectId: projectA, title: 'Operations export', description: 'Add a weekly export.', users: 'Operations leads', impact: 'Faster reviews.', idempotencyKey: 'feature-key' };
  const feature = await client(featureBody, bobSession);
  assert.equal(feature.response.status, 201);
  assert.equal((await client({ ...featureBody, title: 'Changed feature' }, bobSession)).json.duplicate, true);
  const featureId = feature.json.feature.id;
  const staffQuestion = await staff({ action: 'reply_feature', orgId: orgA, featureId, message: 'Who should receive the export?' });
  assert.equal(staffQuestion.response.status, 201);
  const clarification = { action: 'reply_feature', orgId: orgA, featureId, message: 'The finance leads.', requestId: 'clarification-1' };
  assert.equal((await client(clarification, bobSession)).response.status, 201);
  assert.equal((await client(clarification, bobSession)).json.duplicate, true);
  const featureThread = (await call('/api/portal/workspace?orgId=' + orgA, { session: bobSession })).json.features.find(item => item.id === featureId);
  assert.deepEqual(featureThread.messages.map(item => item.body), ['Who should receive the export?', 'The finance leads.']);
  assert.equal((await client({ ...clarification, orgId: orgB }, aliceSession)).response.status, 404);
  const scoped = await staff({ action: 'set_feature_scope', orgId: orgA, featureId, status: 'Awaiting approval', proposedCost: '₦500,000', proposedSchedule: 'Two weeks', decisionReason: 'Reporting change.' });
  assert.equal(scoped.response.status, 200);
  const revision = scoped.json.feature.scopeRevision;
  assert.equal((await client({ action: 'approve_feature', orgId: orgA, featureId, approval: true }, bobSession)).response.status, 409);
  assert.equal((await client({ action: 'approve_feature', orgId: orgA, featureId, scopeRevision: revision - 1, approval: true }, bobSession)).response.status, 409);
  const approval = await client({ action: 'approve_feature', orgId: orgA, featureId, scopeRevision: revision, approval: true }, bobSession);
  assert.equal(approval.response.status, 200);
  assert.equal(approval.json.feature.status, 'Planned');
  assert.equal((await staff({ action: 'set_feature_scope', orgId: orgA, featureId, status: 'Planned', proposedCost: '₦600,000' })).response.status, 409);
  assert.equal((await client({ action: 'approve_feature', orgId: orgA, featureId, scopeRevision: approval.json.feature.scopeRevision, approval: true }, bobSession)).response.status, 409);

  const milestone = await staff({ action: 'create_milestone', orgId: orgA, projectId: projectA, title: 'Review export' });
  const deliverable = await staff({ action: 'submit_deliverable', orgId: orgA, milestoneId: milestone.json.milestone.id, version: 'v1', summary: 'First version.' });
  assert.equal((await client({ action: 'approve_deliverable', orgId: orgA, deliverableId: deliverable.json.deliverable.id }, bobSession)).response.status, 200);
  const second = await staff({ action: 'submit_deliverable', orgId: orgA, milestoneId: milestone.json.milestone.id, version: 'v2', summary: 'Second version.' });
  assert.equal((await client({ action: 'request_deliverable_changes', orgId: orgA, deliverableId: second.json.deliverable.id, comment: 'Add totals.' }, bobSession)).response.status, 200);
  assert.equal((await client({ action: 'approve_deliverable', orgId: orgA, deliverableId: second.json.deliverable.id }, bobSession)).response.status, 409);

  const intake = { action: 'create_ticket', orgId: orgA, requesterId: bobId, title: 'Logged call', description: 'Staff intake.', impact: 'One user blocked.', requestId: 'intake-42', sourceReceiptId: 'phone-42', channel: 'phone' };
  const logged = await staff(intake);
  const loggedDuplicate = await staff({ ...intake, title: 'Changed intake' });
  assert.equal(logged.response.status, 201);
  assert.equal(loggedDuplicate.json.duplicate, true);
  const staffReply = { action: 'reply_ticket', orgId: orgA, ticketId: logged.json.ticket.id, message: 'We have picked this up.', requestId: 'reply-42' };
  assert.equal((await staff(staffReply)).response.status, 200);
  const staffReplyRetry = await staff({ ...staffReply, message: 'Retry should not duplicate.' });
  assert.equal(staffReplyRetry.response.status, 200);
  assert.equal(staffReplyRetry.json.duplicate, true);
  assert.equal((await staff({ action: 'record_effort', orgId: orgA, ticketId: logged.json.ticket.id, minutes: 30, approved: true })).response.status, 201);
  const mergeA = await staff({ ...intake, requestId: 'merge-a', sourceReceiptId: 'whatsapp-1', channel: 'whatsapp', title: 'WhatsApp report' });
  const mergeB = await staff({ ...intake, requestId: 'merge-b', sourceReceiptId: 'email-2', channel: 'email', title: 'Email report' });
  const merged = await staff({ action: 'merge_ticket', orgId: orgA, canonicalTicketId: mergeA.json.ticket.id, sourceTicketId: mergeB.json.ticket.id });
  assert.equal(merged.response.status, 200);
  assert.equal(merged.json.ticket.mergedTicketId, mergeB.json.ticket.id);
  const mergedWorkspace = await call(`/api/portal/workspace?orgId=${orgA}`, { session: bobSession });
  assert.equal(mergedWorkspace.json.tickets.find(item => item.id === mergeA.json.ticket.id).mergedSources.length, 2);
  assert.deepEqual(new Set(mergedWorkspace.json.tickets.find(item => item.id === mergeA.json.ticket.id).mergedSources.map(item => item.sourceReceiptId)), new Set(['whatsapp-1', 'email-2']));
  assert.equal(Object.hasOwn(mergedWorkspace.json, 'notificationDelivery'), false);
  const staffWorkspace = await call('/api/admin/portal/workspace?orgId=' + orgA, { staff: true });
  assert.equal(staffWorkspace.json.notificationDelivery.pending > 0, true);

  assert.equal((await call(`/api/portal/export/${orgA}`, { session: bobSession })).response.status, 403);
  const exportResult = await call(`/api/portal/export/${orgA}`, { session: aliceSession, raw: true });
  assert.equal(exportResult.response.status, 200);
  assert.match(exportResult.text, /Included hours/);
  assert.match(exportResult.text, /0\.5/);
  assert.equal((await call(`/api/portal/reports/${orgA}`, { session: bobSession })).response.status, 403);
  const datedReport = await call(activePlan.reportUrl, { session: aliceSession, raw: true });
  assert.equal(datedReport.response.status, 200);
  assert.match(datedReport.text, /"Approved hours used","0\.5"/);
  assert.match(datedReport.text, /"Broken workflow","2"/);
  assert.doesNotMatch(datedReport.text, /Email report/);
  const emptyReport = await call(`/api/portal/reports/${orgA}?month=2020-01`, { session: aliceSession, raw: true });
  assert.match(emptyReport.text, /"Response compliance","Not applicable"/);
  assert.equal((await call(`/api/portal/reports/${orgA}?month=2020-99`, { session: aliceSession })).response.status, 400);
  const demoOne = await call('/api/portal/demo', { method: 'POST' });
  const demoTwo = await call('/api/portal/demo', { method: 'POST' });
  assert.equal(demoOne.response.status, 201);
  assert.equal(demoTwo.response.status, 201);
  assert.notEqual(demoOne.json.organizationId, demoTwo.json.organizationId);
  assert.equal((await call(`/api/portal/workspace?orgId=${demoOne.json.organizationId}`, { session: demoOne.session })).response.status, 200);
  assert.equal((await call(`/api/portal/workspace?orgId=${demoTwo.json.organizationId}`, { session: demoTwo.session })).response.status, 200);
  assert.equal((await staff({ action: 'revoke_membership', orgId: orgA, userId: bobId })).response.status, 200);
  assert.equal((await call(`/api/portal/workspace?orgId=${orgA}`, { session: bobSession })).response.status, 401);
  assert.ok(aliceId);
});
