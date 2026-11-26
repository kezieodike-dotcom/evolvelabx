import { ArrowRight, ArrowUpRight, ShoppingBag, BriefcaseBusiness, HeartHandshake, BookOpen } from 'lucide-react';
import type { Content } from '../content';
import profileOne from '../assets/images/portraits/profile-1.webp';
import profileTwo from '../assets/images/portraits/profile-2.webp';
import profileThree from '../assets/images/portraits/profile-3.webp';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink as Link } from './SiteLink';
import { ClientLogos } from './ClientLogos';
import { HomeExplore } from './HomeExplore';
import { useReveal } from './useReveal';
import { CapabilityIllustration, isCapabilitySlug, type CapabilitySlug } from './CapabilityIllustration';
import { SoftwareSpotlight, softwareSolutionsPath } from './SoftwareSolutions';

const capabilityCopy: Record<CapabilitySlug, { title: string; summary: string }> = {
  consulting: {
    title: 'Fix and improve your website',
    summary: 'We fix bugs and add new features. We also help you pick the right tools and decide when to use AI.',
  },
  software: {
    title: 'Build software for your team',
    summary: 'We build tools to track stock, take bookings, and send requests to the right person.',
  },
  automation: {
    title: 'Spend less time on repeat work',
    summary: 'We use AI and simple rules to sort requests, move data, and flag what needs a human check.',
  },
  training: {
    title: 'Teach your team to use new tools',
    summary: 'We show your team how to use AI, spreadsheets, and new software. They learn by doing real tasks.',
  },
  websites: {
    title: 'Build a website or online store',
    summary: 'We build fast sites so people can find your business, book a service, or shop online.',
  },
};

const industryIcons = { retail: ShoppingBag, corporate: BriefcaseBusiness, nonprofits: HeartHandshake, education: BookOpen };

export function HomePage({ open, content }: { open: (options?: EnquiryOptions) => void; content: Content[] }) {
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
          <h1>Build a smarter business with <span>technology.</span></h1>
          <p>Technology consulting, custom software and AI automation. We connect your systems and help your team put them to work.</p>
          <div className="hero-actions">
            <button className="button primary" onClick={() => open()}>Book a Consultation <ArrowUpRight size={18} /></button>
            <a href="#capabilities" className="text-link">Explore our capabilities <ArrowRight size={17} /></a>
          </div>
        </div>
      </div>
    </section>

    <ClientLogos />
    <SoftwareSpotlight />

    <section className="section container home-services" id="capabilities">
      <div className="section-top" data-reveal>
        <div className="section-title"><h2>What we do</h2></div>
      </div>
      <div className="home-service-grid">
        {[...services].sort((a, b) => Number(a.slug === 'websites') - Number(b.slug === 'websites')).map(service => {
          const { title, summary } = service.status === 'published' ? service : capabilityCopy[service.slug];
          return <Link key={service.slug} to={`/services/${service.slug}`} className={`capability-card tone-${service.slug}${service.slug === 'websites' ? ' capability-wide' : ''}`} data-reveal>
            <CapabilityIllustration slug={service.slug} />
            <div>
              <h3>{title}</h3>
              <p>{summary}</p>
              <span className="capability-link">Learn more <ArrowRight size={16} aria-hidden="true" /></span>
            </div>
          </Link>;
        })}
      </div>
    </section>

    <section className="home-solutions section"><div className="container">
      <div className="section-top" data-reveal><div className="section-title"><span className="eyebrow">BUILT AROUND YOUR WORLD</span><h2>Your industry. A more connected future.</h2><p>Practical solutions shaped around the way you work.</p></div><Link to={softwareSolutionsPath} className="text-link">Explore industry software <ArrowUpRight size={18} /></Link></div>
      <div className="industry-tiles">{industries.map(solution => {
        const Icon = industryIcons[solution.slug as keyof typeof industryIcons] || BriefcaseBusiness;
        return <Link to={`/solutions/${solution.slug}`} key={solution.slug} className={`industry-tile industry-${solution.slug}`} data-reveal><span className="capability-icon"><Icon size={25} strokeWidth={1.6} /></span><h3>{solution.title}</h3><p>{solution.summary}</p><ArrowUpRight className="tile-arrow" size={19} /></Link>;
      })}</div>
    </div></section>

    <HomeExplore />

    <section className="home-cta container"><div><span className="eyebrow">LET’S MOVE FORWARD</span><h2>What could work better in your business?</h2><p>Let’s find the right next step together.</p></div><button className="button white-button" onClick={() => open()}>Book a Consultation <ArrowUpRight size={18} /></button></section>
  </div>;
}
