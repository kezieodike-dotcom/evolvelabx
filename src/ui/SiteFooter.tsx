import { ArrowUpRight, Facebook, Instagram, Linkedin, Youtube } from 'lucide-react';
import { sitemapPath } from '../../shared/sitemap.mjs';
import type { Content } from '../content';
import { Brand } from './Brand';
import { SiteLink } from './SiteLink';
import './site-footer.css';

const exploreLinks = [['Programs','/services'],['Training','/solutions'],['Blog','/blog'],['Resources','/resources'],['Impact','/impact'],['About','/about']] as const;

const socialProfiles = [
  { name: 'Instagram', Icon: Instagram, href: import.meta.env.VITE_SOCIAL_INSTAGRAM_URL },
  { name: 'Facebook', Icon: Facebook, href: import.meta.env.VITE_SOCIAL_FACEBOOK_URL },
  { name: 'X', href: import.meta.env.VITE_SOCIAL_X_URL },
  { name: 'LinkedIn', Icon: Linkedin, href: import.meta.env.VITE_SOCIAL_LINKEDIN_URL },
  { name: 'YouTube', Icon: Youtube, href: import.meta.env.VITE_SOCIAL_YOUTUBE_URL },
];

type FooterProps = {
  content: Content[];
  policies: [string, { title: string }][];
  onConsultation: () => void;
  onCookieSettings: () => void;
};

export function SiteFooter({ content, policies, onConsultation, onCookieSettings }: FooterProps) {
  const services = content.filter(item => item.kind === 'service');

  return <footer id="site-footer" className="site-footer">
    <div className="container">
      <nav className="footer-directory" aria-label="Footer navigation">
        {services.length > 0 && <div>
          <h2>What we do</h2>
          <ul>{services.map(service => <li key={service.slug}>
            <SiteLink to={`/services/${service.slug}`}>{service.title}</SiteLink>
          </li>)}</ul>
        </div>}
        <div>
          <h2>Explore</h2>
          <ul>{exploreLinks.map(([label, path]) => <li key={path}>
            <SiteLink to={path}>{label}</SiteLink>
          </li>)}</ul>
        </div>
        <div className="footer-work">
          <h2>Work with us</h2>
          <ul>
            <li><SiteLink to="/projects">Project catalog</SiteLink></li>
            <li><SiteLink to="/apps">White-label apps</SiteLink></li>
            <li><SiteLink to="/portal">Client portal</SiteLink></li>
          </ul>
          <button type="button" onClick={onConsultation} className="footer-contact">
            Let’s talk <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </div>
      </nav>

      <div className="footer-identity">
        <SiteLink to="/" aria-label="Evolvelabx home"><Brand surface="dark" /></SiteLink>
        <div className="footer-profile">
          <p className="footer-tagline">Building projects for global impact</p>
          <div className="footer-socials" role="group" aria-label="Social media">
            {socialProfiles.map(({ name, Icon, href }) => {
              const url = href?.trim();
              const icon = Icon ? <Icon size={22} aria-hidden="true" /> : <span className="footer-social-x" aria-hidden="true">𝕏</span>;
              return url?.startsWith('https://') && URL.canParse(url)
                ? <a key={name} href={url} aria-label={`Evolvelabx on ${name}`}>{icon}</a>
                : <span key={name} role="img" aria-label={`${name} profile pending`}>{icon}</span>;
            })}
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Evolvelabx</span>
        <div className="footer-policies">
          {policies.map(([key, policy]) => <SiteLink key={key} to={key}>{key === '/cookies' ? 'Cookies' : policy.title}</SiteLink>)}
          <SiteLink to={sitemapPath}>Sitemap</SiteLink>
          <button type="button" onClick={onCookieSettings}>Cookie settings</button>
        </div>
      </div>
    </div>
  </footer>;
}
