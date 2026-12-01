import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, ShoppingBag, BriefcaseBusiness, HeartHandshake, BookOpen } from 'lucide-react';
import { defaultHomeHeadline } from '../../shared/site-pages.mjs';
import type { Content } from '../content';
import { ServiceCarousel } from '@/components/ui/services-card';
import shopPhoto from '../assets/images/industries/retail.webp';
import teamPhoto from '../assets/images/industries/corporate.webp';
import charityPhoto from '../assets/images/industries/nonprofits.webp';
import schoolPhoto from '../assets/images/industries/education.webp';
import profileOne from '../assets/images/portraits/profile-1.webp';
import profileTwo from '../assets/images/portraits/profile-2.webp';
import profileThree from '../assets/images/portraits/profile-3.webp';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink as Link } from './SiteLink';
import { ClientLogos } from './ClientLogos';
import type { ActivityFeed } from './ActivitySchedule';
import { HomeExplore } from './HomeExplore';
import { useReveal } from './useReveal';
import { CapabilityPreview, isCapabilitySlug, type CapabilitySlug } from './CapabilityPreview';
import { SoftwareSpotlight, softwareSolutionsPath } from './SoftwareSolutions';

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

const industryCards = {
  retail: { image: shopPhoto, Icon: ShoppingBag, title: 'Shops and online stores', summary: 'Sell goods and see what you have in stock.' },
  corporate: { image: teamPhoto, Icon: BriefcaseBusiness, title: 'Companies', summary: 'Share updates and send requests to the right people.' },
  nonprofits: { image: charityPhoto, Icon: HeartHandshake, title: 'Nonprofits', summary: 'Track gifts, plan events, and thank the people who give.' },
  education: { image: schoolPhoto, Icon: BookOpen, title: 'Schools and colleges', summary: 'Keep student records and share news with parents.' },
};

const headlineIndustries = ['hotel', 'supermarket', 'school', 'bank', 'restaurant', 'company'];
const headlineEndings = [...headlineIndustries, 'industry'];
const headlineIntervalMs = 3000;

function HomeHeadline() {
  const [industryIndex, setIndustryIndex] = useState(0);
  const [allowMotion, setAllowMotion] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setAllowMotion(!preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!allowMotion || paused) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndustryIndex(index => (index + 1) % headlineIndustries.length);
    }, headlineIntervalMs);
    return () => window.clearInterval(timer);
  }, [allowMotion, paused]);

  const activeIndustry = allowMotion ? headlineIndustries[industryIndex] : 'industry';
  const endings = <span className="hero-heading-endings" aria-hidden="true">
    {headlineEndings.map(industry => <span className="hero-heading-ending" key={industry}
      data-active={industry === activeIndustry || undefined}>for your <em>{industry}.</em></span>)}
  </span>;
  const action = paused ? 'Resume headline rotation' : 'Pause headline rotation';

  return <h1 aria-label={defaultHomeHeadline}>
    Build a smarter business{' '}
    {allowMotion ? <button type="button" className="hero-heading-toggle" aria-label={action} title={action}
      onClick={() => setPaused(value => !value)}>{endings}</button> : endings}
  </h1>;
}

export function HomePage({ open, activity }: { open: (options?: EnquiryOptions) => void; activity: ActivityFeed }) {
  const { content } = activity;
  const page = content.find(item => item.slug === 'page-home');
  const customHeadline = page?.status === 'published'
    && page.title !== defaultHomeHeadline
    && page.title !== 'Build a smarter business with technology.'
    ? page.title : undefined;
  const services = content.filter((item): item is Content & { slug: CapabilitySlug } => item.kind === 'service' && isCapabilitySlug(item.slug));
  const industries = content.filter(item => item.kind === 'solution' && item.slug !== 'hospitality');
  const reveal = useReveal(content.map(item => `${item.kind}/${item.slug}`).join('|'));
  return <div className="refined-home" ref={reveal}>
    <section className="hero">
      <div className="container">
        <div className="hero-copy">
          <div className="hero-audience">
            <span className="hero-avatars" aria-hidden="true">{[profileOne, profileTwo, profileThree].map(profile => <img key={profile} src={profile} alt="" width={34} height={34} />)}</span>
            <span>Trusted by 136 businesses</span>
          </div>
          {customHeadline ? <h1>{customHeadline}</h1> : <HomeHeadline />}
          <p>{page?.summary}</p>
          <div className="hero-actions">
            <button className="button primary" onClick={() => open()}>Book a Consultation <ArrowUpRight size={18} /></button>
            <a href="#capabilities" className="text-link">Explore our capabilities <ArrowRight size={17} /></a>
          </div>
        </div>
      </div>
    </section>

    <ClientLogos selected={page?.fields?.logos} />
    <SoftwareSpotlight />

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

    <section className="home-solutions section" aria-labelledby="home-industries-title">
      <div className="container">
        <div className="section-top" data-reveal>
          <h2 id="home-industries-title">Software for the work you do</h2>
          <Link to={softwareSolutionsPath} className="text-link">See what we build <ArrowUpRight size={18} aria-hidden="true" /></Link>
        </div>
      </div>
      <ServiceCarousel services={industries.map(solution => {
        const card = industryCards[solution.slug as keyof typeof industryCards];
        const { title, summary } = solution.status === 'published' ? solution : card ?? solution;
        return {
          href: `/solutions/${solution.slug}`,
          title,
          description: summary,
          icon: card?.Icon ?? BriefcaseBusiness,
          tone: `industry-${solution.slug}`,
          image: card?.image ?? solution.image,
        };
      })} />
    </section>

    <HomeExplore activity={activity} open={open} />

    <section className="home-cta container"><div><span className="eyebrow">LET’S MOVE FORWARD</span><h2>What could work better in your business?</h2><p>Let’s find the right next step together.</p></div><button className="button white-button" onClick={() => open()}>Book a Consultation <ArrowUpRight size={18} /></button></section>
  </div>;
}
