import { useEffect, useState } from 'react';
import { errorMessage } from './staffApi';
import type { StaffRequest } from './staffApi';

export type StaffCollection<T> = ReturnType<typeof useStaffCollection<T>>;

export function useStaffCollection<T>(request: StaffRequest, path: string, enabled = true) {
  const [items, setItems] = useState<T[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(enabled);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    setLoading(true);
    setError('');
    const controller = new AbortController();
    const { signal } = controller;
    request<T[]>(path, { signal }).then(
      result => {
        if (signal.aborted) return;
        setItems(result);
        setLoading(false);
      },
      error => {
        if (signal.aborted) return;
        setError(errorMessage(error));
        setLoading(false);
      },
    );
    return () => controller.abort();
  }, [request, path, enabled, attempt]);

  function reload() {
    setError('');
    setLoading(true);
    setAttempt(previous => previous + 1);
  }

  return { items, setItems, error, loading, reload };
}
