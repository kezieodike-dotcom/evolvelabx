import { portalReportWindow } from './portal-service-calendar.mjs';

const roundHours = minutes => Math.round(minutes / 60 * 100) / 100;

function csvCell(value) {
  const raw = String(value ?? '');
  const safe = /^[\s=+\-@]/.test(raw) ? "'" + raw : raw;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function effortTotals(db, organizationId, from, until) {
  const effort = db.prepare(`SELECT coalesce(sum(e.minutes),0) AS minutes,
    count(CASE WHEN e.engineer LIKE 'site:%' THEN 1 END) AS visits
    FROM portal_effort e JOIN portal_tickets t ON t.id=e.ticket_id
    WHERE t.org_id=? AND e.approved=1 AND e.created_at>=? AND e.created_at<?`).get(organizationId, from, until);
  return { hoursUsed: roundHours(effort.minutes), visitsUsed: Number(effort.visits) };
}

export function portalServiceReport(db, organization, plan, month, timestamp = new Date()) {
  const range = portalReportWindow(plan?.timezone, month, timestamp);
  const tickets = db.prepare(`SELECT public_id,title,status,priority,classification,channel,
    coalesce(received_at,created_at) AS received_at,first_response_at,response_due_at
    FROM portal_tickets WHERE org_id=? AND merged_into_id IS NULL
      AND coalesce(received_at,created_at)>=? AND coalesce(received_at,created_at)<?
    ORDER BY received_at, public_id`).all(organization.id, range.from, range.until);
  const monthlyUsage = effortTotals(db, organization.id, range.from, range.until);
  const day = 86_400_000;
  const planEnd = plan?.coverageEnd ? new Date(Date.parse(plan.coverageEnd) + day).toISOString() : null;
  const termUsage = plan ? effortTotals(db, organization.id, plan.coverageStart || range.from, planEnd || range.until) : null;
  const generatedAt = timestamp.toISOString();
  const eligible = tickets.filter(ticket => ticket.response_due_at && (ticket.first_response_at || ticket.response_due_at <= generatedAt));
  const onTime = eligible.filter(ticket => ticket.first_response_at && ticket.first_response_at <= ticket.response_due_at).length;
  const byTitle = new Map();
  for (const ticket of tickets) {
    const key = ticket.title.trim().toLowerCase();
    const repeat = byTitle.get(key) || { title: ticket.title, count: 0 };
    repeat.count++;
    byTitle.set(key, repeat);
  }
  const repeatIssues = [...byTitle.values()].filter(issue => issue.count > 1).sort((left, right) => right.count - left.count);
  const recommendations = [];
  if (eligible.length > onTime) recommendations.push('Review missed first-response targets and confirm on-duty backup coverage.');
  if (repeatIssues.length) recommendations.push('Review recurring ticket titles for a shared cause and a permanent fix.');
  const summary = {
    month: range.month, generatedAt, ticketCount: tickets.length, responseEligible: eligible.length,
    respondedOnTime: onTime, responseCompliance: eligible.length ? Math.round(onTime / eligible.length * 100) : null,
    ...monthlyUsage, termUsage, repeatIssues, recommendations,
  };
  const rows = [
    ['Monthly service report', organization.name, range.month],
    ['Generated', generatedAt],
    ['Service plan', plan?.planName || ''],
    ...(plan && termUsage ? [
      ['Service period', plan.coverageStart?.slice(0, 10) || '', plan.coverageEnd?.slice(0, 10) || ''],
      ['Included hours', plan.includedHours, 'Service period usage', termUsage.hoursUsed],
      ['Included visits', plan.includedVisits, 'Service period usage', termUsage.visitsUsed],
    ] : []),
    ['Ticket volume', summary.ticketCount],
    ['Eligible first responses', summary.responseEligible],
    ['On-time first responses', summary.respondedOnTime],
    ['Response compliance', summary.responseCompliance === null ? 'Not applicable' : summary.responseCompliance + '%'],
    ['Approved hours used', summary.hoursUsed],
    ['Approved visits used', summary.visitsUsed],
    [],
    ['Repeat issue title', 'Tickets'],
    ...repeatIssues.map(issue => [issue.title, issue.count]),
    ...recommendations.map(recommendation => ['Recommended action', recommendation]),
    [],
    ['Ticket', 'Title', 'Status', 'Priority', 'Classification', 'Channel', 'Received', 'First response', 'Response due'],
    ...tickets.map(ticket => [ticket.public_id, ticket.title, ticket.status, ticket.priority, ticket.classification, ticket.channel, ticket.received_at,
      ticket.first_response_at, ticket.response_due_at]),
  ];
  return { summary, csv: rows.map(row => row.map(csvCell).join(',')).join('\r\n') };
}
