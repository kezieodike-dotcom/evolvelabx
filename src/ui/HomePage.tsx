import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { techTeamPath } from '../../shared/metadata.mjs';
import { defaultHomeHeadline, defaultHomeSummary, trustedBusinessCount } from '../../shared/site-pages.mjs';
import type { Content } from '../content';
import { publicApps } from '../siteContent';
import profileOne from '../assets/images/portraits/profile-1.webp';
import profileTwo from '../assets/images/portraits/profile-2.webp';
import profileThree from '../assets/images/portraits/profile-3.webp';
import startupPlanning from '../assets/images/programs/startup.webp';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink as Link } from './SiteLink';
import { ClientLogos } from './ClientLogos';
import type { ActivityFeed } from './ActivitySchedule';
import { HomeExplore } from './HomeExplore';
import { HomeMobileApps } from './HomeMobileApps';
import { useReveal } from './useReveal';
import { CapabilityPreview, isCapabilitySlug, type CapabilitySlug } from './CapabilityPreview';
import { KidsCodingIntro } from './KidsCoding';
import { SoftwareSpotlight } from './SoftwareSolutions';

const capabilityCopy: Record<CapabilitySlug, { label: string; title: string; summary: string }> = {
  consulting: {
    label: 'Websites',
    title: 'Fix and improve your website',
    summary: 'We fix bugs and add new features. We also help you pick the right tools and decide when to use AI.',
  },
  software: {
    label: 'Custom software',
    title: 'Build software for your team',
    summary: 'We build tools to track stock, take bookings, and send requests to the right person.',
  },
  automation: {
    label: 'AI workflows',
    title: 'Integrate AI into your workflow',
    summary: 'We connect AI to the tools you use every day. It can sort requests, move data, and flag work for your team to check.',
  },
  training: {
    label: 'Team training',
    title: 'Teach your team to use new tools',
    summary: 'We show your team how to use AI, spreadsheets, and new software. They learn by doing real tasks.',
  },
};

const previousHomeHeadlines = new Set([
  'Build a smarter business for your industry.',
  'Build a smarter business with technology.',
]);
const previousHomeSummary = 'Technology consulting, custom software and AI automation. We connect your systems and help your team put them to work.';

export function HomePage({ open, activity }: { open: (options?: EnquiryOptions) => void; activity: ActivityFeed }) {
  const { content } = activity;
  const page = content.find(item => item.slug === 'page-home');
  const headline = page?.status === 'published' && !previousHomeHeadlines.has(page.title)
    ? page.title : defaultHomeHeadline;
  const emphasis = /\btechnology\b/i.exec(headline);
  const summary = page?.status === 'published' && page.summary !== previousHomeSummary
    ? page.summary : defaultHomeSummary;
  const services = content.filter((item): item is Content & { slug: CapabilitySlug } => item.kind === 'service' && isCapabilitySlug(item.slug));
  const reveal = useReveal(content.map(item => `${item.kind}/${item.slug}`).join('|'));
  return <div className="refined-home" ref={reveal}>
    <section className="hero" id="home-hero">
      <div className="container">
        <div className="hero-copy">
          <div className="hero-audience">
            <span className="hero-avatars" aria-hidden="true">{[profileOne, profileTwo, profileThree].map(profile => <img key={profile} src={profile} alt="" width={34} height={34} />)}</span>
            <span>Trusted by {trustedBusinessCount} businesses</span>
          </div>
          <h1>{emphasis ? <>
            {headline.slice(0, emphasis.index)}<em>{emphasis[0]}</em>{headline.slice(emphasis.index + emphasis[0].length)}
          </> : headline}</h1>
          <p>{summary}</p>
          <div className="hero-actions">
            <button className="button primary" onClick={() => open()}>Get started <ArrowUpRight size={18} /></button>
          </div>
        </div>
      </div>
    </section>

    <ClientLogos selected={page?.fields?.logos} />
    <SoftwareSpotlight />

    <section className="home-business-idea" id="business-idea" aria-labelledby="business-idea-title">
      <div className="container home-business-idea-inner">
        <div>
          <h2 id="business-idea-title">Have a new business idea? <span>Let us be your tech team.</span></h2>
          <p>We help you decide what to build first, develop and test your website or app, and support you after launch.</p>
          <Link to={techTeamPath} className="button primary">
            Learn more <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <img src={startupPlanning} alt="" width={960} height={540} loading="lazy" decoding="async" />
      </div>
    </section>

    <section className="section container home-services" id="capabilities" aria-labelledby="capabilities-title">
      <div className="section-top" data-reveal>
        <div className="section-title"><h2 id="capabilities-title">What we do</h2></div>
      </div>
      <div className="home-service-grid">
        {services.map(service => {
          const card = capabilityCopy[service.slug];
          const { title, summary } = service.status === 'published' ? service : card;
          return <Link key={service.slug} to={`/services/${service.slug}`} className={`capability-card tone-${service.slug}`} data-reveal>
            <CapabilityPreview slug={service.slug} />
            <div className="capability-card-copy">
              <span className="eyebrow">{card.label}</span>
              <h3>{title}</h3>
              <p>{summary}</p>
              <span className="capability-link">Learn more <ArrowRight size={16} aria-hidden="true" /></span>
            </div>
          </Link>;
        })}
      </div>
    </section>

    <KidsCodingIntro />

    <HomeMobileApps apps={publicApps(content)} />

    <HomeExplore activity={activity} open={open} />

    <section className="home-cta container"><div><span className="eyebrow">LET’S MOVE FORWARD</span><h2>What could work better in your business?</h2><p>Let’s find the right next step together.</p></div><button className="button white-button" onClick={() => open()}>Book a Consultation <ArrowUpRight size={18} /></button></section>
  </div>;
}
