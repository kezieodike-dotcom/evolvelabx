export type Staff = { role: 'admin' | 'editor'; email: string | null; portalAccess?: boolean };
export type StaffAccess =
  | { mode: 'cloudflare'; signInUrl: string; signOutUrl: string; publicUrl: string }
  | { mode: 'local' | 'unavailable' };

export class StaffApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message);
  }
}

export async function readStaffResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new StaffApiError(data?.error || 'The workspace could not be reached. Try again.', response.status, data?.code);
  }
  return data as T;
}

export type StaffRequest = <T>(path: string, options?: { body?: unknown; raw?: Blob; signal?: AbortSignal; download?: boolean }) => Promise<T>;

export function staffRequest(token: string): StaffRequest {
  return async <T>(path: string, { body, raw, signal, download }: { body?: unknown; raw?: Blob; signal?: AbortSignal; download?: boolean } = {}) => {
    const response = await fetch(`/api/admin/${path}`, {
      method: raw || body !== undefined ? 'POST' : 'GET',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(raw && { 'Content-Type': 'application/octet-stream' }),
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
      signal,
    });
    return download && response.ok ? (await response.blob()) as T : readStaffResponse<T>(response);
  };
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}
