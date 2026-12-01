import { test } from 'node:test';
import assert from 'node:assert/strict';
import { portalServiceCalendar } from '../server/portal-service-calendar.mjs';

const plan = {
  timezone: 'Africa/Lagos',
  opensAt: '09:00',
  closesAt: '18:00',
  workingDays: [1, 2, 3, 4, 5],
  holidays: ['2026-12-07'],
  responseMinutes: { normal: 240, high: 120, critical: 30 },
};

test('critical first response uses covered time and preserves the next covered opening', () => {
  const friday = portalServiceCalendar(plan, '2026-12-04T17:45:00+01:00', 'critical');
  assert.deepEqual(friday, { covered: true, nextOpening: null, dueAt: '2026-12-08T08:15:00.000Z' });
  const outside = portalServiceCalendar(plan, '2026-12-05T09:00:00+01:00', 'high');
  assert.deepEqual(outside, { covered: false, nextOpening: '2026-12-08T08:00:00.000Z', dueAt: '2026-12-08T10:00:00.000Z' });
});

test('calendar calculates with the timezone in effect at the next working day', () => {
  const result = portalServiceCalendar({ ...plan, timezone: 'Europe/London', holidays: [] }, '2026-03-27T19:00:00Z', 'normal');
  assert.deepEqual(result, { covered: false, nextOpening: '2026-03-30T08:00:00.000Z', dueAt: '2026-03-30T12:00:00.000Z' });
});
