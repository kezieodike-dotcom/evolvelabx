export function httpsUrl(value) {
  const url = URL.parse(value || '');
  return url?.protocol === 'https:' && !url.username && !url.password ? url : null;
}

export async function handOffEmail({ endpoint, token, request, id, message, attempts, now }) {
  let response;
  try {
    response = await request(endpoint.href, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000),
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': id, ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(message),
    });
  } catch {
    // The adapter can deduplicate an uncertain handoff by its stable message ID.
  }
  if (response?.ok) return { status: 'handedOff', next: 0 };
  if (attempts >= 8 || (response && response.status < 500 && ![408,429].includes(response.status))) {
    return { status: 'failed', next: 0 };
  }
  const retryAfter = response?.headers.get('Retry-After');
  const seconds = Number(retryAfter);
  const specified = retryAfter ? (Number.isFinite(seconds) ? seconds * 1000 : Date.parse(retryAfter) - now()) || 0 : 0;
  return { status: 'pending', next: now() + Math.max(30_000 * 2 ** (attempts - 1), Math.min(specified, 3_600_000)) };
}
