import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from './staffApi';
import type { StaffRequest } from './staffApi';

type StaffNotice = {
  id: number;
  action: 'client.changes_requested' | 'portal.feature_requested' | 'portal.critical_ticket' | 'lead.created' | 'content.draft' | 'content.published' | 'content.archived';
  entity: string;
  created_at: string;
  title: string | null;
  read: 0 | 1;
};

type Feed = { items: StaffNotice[]; unread: number };

export function useStaffNotifications(request: StaffRequest, enabled: boolean) {
  const [feed, setFeed] = useState<Feed>({ items: [], unread: 0 });
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const savingRef = useRef(false);

  const refresh = useCallback(async () => {
    if (!enabled || pending.current || savingRef.current) return;
    const controller = new AbortController();
    pending.current = controller;
    try {
      const result = await request<Feed>('notifications', { signal: controller.signal });
      if (!controller.signal.aborted) { setFeed(result); setError(''); }
    } catch (error) {
      if (!controller.signal.aborted) setError(errorMessage(error));
    } finally {
      if (pending.current === controller) pending.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [enabled, request]);

  useEffect(() => {
    if (!enabled) return;
    function visibleRefresh() {
      if (!document.hidden) void refresh();
    }
    visibleRefresh();
    const timer = window.setInterval(visibleRefresh, 30_000);
    document.addEventListener('visibilitychange', visibleRefresh);
    window.addEventListener('focus', visibleRefresh);
    return () => {
      pending.current?.abort();
      pending.current = null;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', visibleRefresh);
      window.removeEventListener('focus', visibleRefresh);
    };
  }, [enabled, refresh]);

  async function markRead(body: { id: number } | { through: number }) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    pending.current?.abort();
    pending.current = null;
    try {
      await request('notifications/read', { body });
    } catch (error) {
      setError(errorMessage(error));
      return;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
    await refresh();
  }

  return { ...feed, loading, error, saving, refresh, markRead };
}
