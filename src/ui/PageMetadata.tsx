import { useEffect } from 'react';
import type { Content } from '../content';
import { getPageMetadata, renderMetadataHead } from '../../shared/metadata.mjs';

export function PageMetadata({ path, item, found }: { path: string; item?: Content; found: boolean }) {
  useEffect(() => {
    const origin = document.querySelector<HTMLMetaElement>('meta[name="site-origin"]')?.content || location.origin;
    const metadata = getPageMetadata(path, { origin, item, found });
    document.head.querySelectorAll('[data-site-meta]').forEach(element => element.remove());
    document.head.insertAdjacentHTML('beforeend', renderMetadataHead(metadata));
  }, [path, item, found]);
  return null;
}
