import { ArrowUpRight } from 'lucide-react';
import type { publicApps } from '../siteContent';
import { appsPath } from '../../shared/apps.mjs';
import { SiteLink } from './SiteLink';
import './home-mobile-apps.css';

export function HomeMobileApps({ apps, title = 'Mobile apps we build' }: { apps: ReturnType<typeof publicApps>; title?: string }) {
  const featured = apps.filter(app => app.category === 'white-label' || app.id === 'custom');
  if (!featured.length) return null;

  return <section className="section home-mobile-apps" id="home-mobile-apps" aria-labelledby="home-mobile-apps-title">
    <div className="container home-mobile-apps-layout">
      <div className="home-mobile-apps-intro">
        <h2 id="home-mobile-apps-title">{title}</h2>
        <p>Manage bookings, stock, payments, and more from your phone.</p>
        <SiteLink to={appsPath} className="text-link">Explore all apps <ArrowUpRight size={18} aria-hidden="true" /></SiteLink>
      </div>
      <ul className="home-mobile-apps-grid" role="list">
        {featured.map(({ id, label, path }) => <li key={id}>
          <SiteLink to={path} className="home-mobile-app-link" data-app={id}>
            <img className="home-mobile-app-icon" src={`/media/app-icons/${id}.svg`} width={72} height={72} alt="" loading="lazy" />
            <span>{label}</span>
          </SiteLink>
        </li>)}
      </ul>
    </div>
  </section>;
}
