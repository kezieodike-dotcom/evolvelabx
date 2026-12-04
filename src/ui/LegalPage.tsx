import { legalArticle } from '../../shared/legal-html.mjs';

export function LegalPage({ path, onPrivacyRequest, onCookieSettings }: {
  path: string; onPrivacyRequest: () => void; onCookieSettings: () => void;
}) {
  return <>
    <div dangerouslySetInnerHTML={{ __html: legalArticle(path) }} />
    {(path === '/privacy' || path === '/cookies') && <div className="container policy-actions">
      {path === '/privacy' ? <button className="button primary" onClick={onPrivacyRequest}>Open privacy request form</button>
        : <button className="button primary" onClick={onCookieSettings}>Manage analytics preference</button>}
    </div>}
  </>;
}
