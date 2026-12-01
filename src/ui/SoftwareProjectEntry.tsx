import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SiteLink } from './SiteLink';

export function useSoftwareOnboardingAvailable(intent: 'softwareRequests' | 'softwarePublicEntry' = 'softwareRequests') {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    fetch('/api/portal/config', { signal: abort.signal })
      .then(async response => response.ok && (await response.json())[intent] === true)
      .then(value => { if (!abort.signal.aborted) setEnabled(value); })
      .catch(() => {});
    return () => abort.abort();
  }, [intent]);
  return enabled;
}

export function SoftwareProjectEntry({ className }: { className: string }) {
  const enabled = useSoftwareOnboardingAvailable('softwarePublicEntry');
  if (!enabled) return null;
  return <SiteLink to="/portal/start" className={className}>Start a software project <ArrowUpRight size={18} aria-hidden="true" /></SiteLink>;
}
