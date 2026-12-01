// Report periods use the site's business day in Lagos (UTC+1).
export function reportDayStart(days, now = Date.now()) {
  const day = 86_400_000;
  const offset = 3_600_000;
  return Math.floor((now + offset) / day) * day - offset - (days - 1) * day;
}
