const minute = 60_000;
const day = 24 * 60 * minute;
const weekdays = [1, 2, 3, 4, 5];
const priorities = ['normal', 'high', 'critical'];
const localTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function validationError(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function timezoneFormatter(timezone) {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
      hourCycle: 'h23',
    });
  } catch {
    throw validationError('Choose a valid coverage time zone.');
  }
}

export function normalizeServiceCalendar(input = {}) {
  const { timezone = 'Africa/Lagos', opensAt = '09:00', closesAt = '18:00' } = input;
  if (typeof timezone !== 'string' || !timezone.trim()) throw validationError('Choose a valid coverage time zone.');
  const format = timezoneFormatter(timezone);
  if (!localTime.test(opensAt) || !localTime.test(closesAt) || opensAt >= closesAt) {
    throw validationError('Enter a closing time after the opening time.');
  }
  const days = input.workingDays ?? weekdays;
  if (!Array.isArray(days) || !days.length || !days.every(value => Number.isInteger(value) && value >= 0 && value <= 6)) {
    throw validationError('Choose at least one staffed day.');
  }
  const holidays = input.holidays ?? [];
  if (!Array.isArray(holidays) || holidays.length > 90 || !holidays.every(validDate)) {
    throw validationError('Enter up to 90 holiday dates in YYYY-MM-DD format.');
  }
  const responseMinutes = Object.fromEntries(priorities.map(priority => {
    const value = input.responseMinutes?.[priority];
    if (value == null || value === '') return [priority, null];
    const duration = Number(value);
    if (!Number.isInteger(duration) || duration < 1 || duration > 30 * 24 * 60) {
      throw validationError('Response targets must be between one minute and 30 days.');
    }
    return [priority, duration];
  }));
  return {
    timezone: format.resolvedOptions().timeZone, opensAt, closesAt,
    workingDays: [...new Set(days)].sort(),
    holidays: [...new Set(holidays)].sort(),
    responseMinutes,
  };
}

function localParts(format, instant) {
  return Object.fromEntries(format.formatToParts(instant).map(({ type, value }) => [type, value]));
}

function atLocalTime(format, date, clock) {
  const nominal = Date.parse(`${date}T${clock}:00.000Z`);
  let candidate = nominal;
  for (let attempt = 0; attempt < 4; attempt++) {
    const { year, month, day: dateOfMonth, hour, minute: minutes } = localParts(format, candidate);
    const displayed = Date.parse(`${year}-${month}-${dateOfMonth}T${hour}:${minutes}:00.000Z`);
    if (displayed === nominal) return candidate;
    candidate += nominal - displayed;
  }
  return null;
}

export function portalReportWindow(timezone, month, now = new Date()) {
  const format = timezoneFormatter(timezone || 'Africa/Lagos');
  const local = localParts(format, now);
  const reportMonth = month || `${local.year}-${local.month}`;
  if (typeof reportMonth !== 'string' || !/^\d{4}-(?:0[1-9]|1[0-2])$/.test(reportMonth) || reportMonth < '1900-01' || reportMonth > '9998-12') {
    throw validationError('Choose a report month in YYYY-MM format.');
  }
  const firstDate = `${reportMonth}-01`;
  const next = new Date(firstDate + 'T00:00:00.000Z');
  next.setUTCMonth(next.getUTCMonth() + 1);
  const nextDate = next.toISOString().slice(0, 10);
  const boundary = date => {
    const midnight = atLocalTime(format, date, '00:00');
    if (midnight !== null) return new Date(midnight).toISOString();
    for (let minuteOfDay = 1; minuteOfDay < 1440; minuteOfDay++) {
      const clock = String(Math.floor(minuteOfDay / 60)).padStart(2, '0') + ':' + String(minuteOfDay % 60).padStart(2, '0');
      const instant = atLocalTime(format, date, clock);
      if (instant !== null) return new Date(instant).toISOString();
    }
    const followingDate = new Date(Date.parse(date) + day).toISOString().slice(0, 10);
    return boundary(followingDate);
  };
  return { month: reportMonth, from: boundary(firstDate), until: boundary(nextDate) };
}

export function portalServiceCalendar(plan, receivedAt, priority = 'normal') {
  const result = { covered: false, nextOpening: null, dueAt: null };
  const received = new Date(receivedAt).getTime();
  if (!plan || receivedAt == null || !Number.isFinite(received)) return result;
  const calendar = normalizeServiceCalendar(plan);
  const format = timezoneFormatter(calendar.timezone);
  const { year, month, day: dateOfMonth } = localParts(format, received);
  const localDate = `${year}-${month}-${dateOfMonth}`;
  const starts = typeof plan.coverageStart === 'string' ? plan.coverageStart.slice(0, 10) : null;
  const ends = typeof plan.coverageEnd === 'string' ? plan.coverageEnd.slice(0, 10) : null;
  const scanStart = starts && starts > localDate ? starts : localDate;
  const firstDay = Date.parse(scanStart);
  const activeDays = new Set(calendar.workingDays);
  const holidays = new Set(calendar.holidays);
  const target = calendar.responseMinutes[priority];
  let remaining = target == null ? null : target * minute;

  for (let offset = 0; offset < 370; offset++) {
    const scan = new Date(firstDay + offset * day);
    const date = scan.toISOString().slice(0, 10);
    if (ends && date > ends) break;
    if (!activeDays.has(scan.getUTCDay()) || holidays.has(date)) continue;
    const open = atLocalTime(format, date, calendar.opensAt);
    const close = atLocalTime(format, date, calendar.closesAt);
    if (open === null || close === null || received >= close) continue;
    if (received >= open) result.covered = true;
    else if (!result.covered && result.nextOpening === null) result.nextOpening = new Date(open).toISOString();
    if (remaining === null) break;
    const start = Math.max(received, open);
    if (close - start >= remaining) {
      result.dueAt = new Date(start + remaining).toISOString();
      break;
    }
    remaining -= close - start;
  }
  return result;
}
