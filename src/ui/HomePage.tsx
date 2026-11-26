import { ArrowRight, ArrowUpRight, Compass, Code2, Workflow, GraduationCap, Globe2, ShoppingBag, BriefcaseBusiness, HeartHandshake, BookOpen } from 'lucide-react';
import { Content, images } from '../content';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink as Link } from './SiteLink';
import { ApproachExplorer } from './ApproachExplorer';
import { useReveal } from './useReveal';
import { EditorialImage } from './EditorialImage';

const serviceIcons = { consulting: Compass, software: Code2, automation: Workflow, training: GraduationCap, websites: Globe2 };
const industryIcons = { retail: ShoppingBag, corporate: BriefcaseBusiness, nonprofits: HeartHandshake, education: BookOpen };

export function HomePage({ open, content }: { open: (options?: EnquiryOptions) => void; content: Content[] }) {
  const services = content.filter(item => item.kind === 'service' && Object.hasOwn(serviceIcons, item.slug));
  const hospitality = content.find(item => item.kind === 'solution' && item.slug === 'hospitality');
  const industries = content.filter(item => item.kind === 'solution' && item.slug !== 'hospitality');
  const reveal = useReveal(content.map(item => `${item.kind}/${item.slug}`).join('|'));
  return <div className="refined-home" ref={reveal}>
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <span className="eyebrow hero-eyebrow"><span className="tiny-line" />YOUR BUSINESS. READY FOR WHAT’S NEXT.</span>
          <h1>Build a smarter business with <span>technology.</span></h1>
          <p>Technology consulting, custom software and AI automation. We connect your systems and help your team put them to work.</p>
          <div className="hero-actions">
            <button className="button primary" onClick={() => open()}>Book a Consultation <ArrowUpRight size={18} /></button>
            <Link to="/services" className="text-link">Explore our services <ArrowRight size={17} /></Link>
          </div>
        </div>
        <div className="connection-scene">
          <div className="scene-heading"><span className="eyebrow">ONE CONNECTED APPROACH</span></div>
          <div className="journey-stack">
            <Link to="/services/consulting" className="journey-card strategy-card"><span className="journey-icon"><Compass size={25} strokeWidth={1.6} /></span><div><span>ADVISE</span><strong className="journey-title">Find the right direction.</strong><p>Clear thinking. A practical plan.</p></div><ArrowUpRight size={18} /></Link>
            <span className="journey-connector" aria-hidden="true" />
            <Link to="/services/software" className="journey-card build-card"><span className="journey-icon"><Code2 size={25} strokeWidth={1.6} /></span><div><span>BUILD & AUTOMATE</span><strong className="journey-title">Make better work possible.</strong><p>Connected tools. Less busywork.</p></div><ArrowUpRight size={20} /></Link>
            <span className="journey-connector" aria-hidden="true" />
            <Link to="/services/training" className="journey-card people-card"><span className="journey-icon"><GraduationCap size={25} strokeWidth={1.6} /></span><div><span>ENABLE</span><strong className="journey-title">Bring your people along.</strong><p>Skills and support that stay useful.</p></div><ArrowUpRight size={18} /></Link>
          </div>
        </div>
      </div>
    </section>

    <section className="section container home-services" id="capabilities">
      <div className="section-top" data-reveal><div className="section-title"><span className="eyebrow">WHAT WE DO</span><h2>The right support. From idea to everyday impact.</h2><p>Strategy, software, automation and training. Everything starts with what your business needs.</p></div><Link to="/services" className="text-link">All services <ArrowUpRight size={18} /></Link></div>
      <div className="home-service-grid">{[...services].sort((a,b) => Number(a.slug === 'websites') - Number(b.slug === 'websites')).map(service => {
        const Icon = serviceIcons[service.slug as keyof typeof serviceIcons];
        return <Link key={service.slug} to={`/services/${service.slug}`} className={`capability-card tone-${service.slug}${service.slug==='websites'?' capability-wide':''}`} data-reveal><span className="capability-icon"><Icon size={26} strokeWidth={1.6} /></span><div><h3>{service.title}</h3><p>{service.summary}</p><span className="capability-link">Explore service <ArrowRight size={16} /></span></div><span className="capability-arrow"><ArrowUpRight size={20} /></span></Link>;
      })}</div>
    </section>

    <section className="home-solutions section"><div className="container">
      <div className="section-top" data-reveal><div className="section-title"><span className="eyebrow">BUILT AROUND YOUR WORLD</span><h2>Your industry. A more connected future.</h2><p>Practical solutions shaped around the way you work.</p></div><Link to="/solutions" className="text-link">All solutions <ArrowUpRight size={18} /></Link></div>
      <div className={`solution-showcase${hospitality?'':' without-feature'}`}>
        {hospitality && <Link to="/solutions/hospitality" className="hospitality-feature" data-reveal>
          <div className="hospitality-image"><EditorialImage src={hospitality.image || images.hospitality} sizes="(min-width: 900px) 45vw, calc(100vw - 40px)"/><span className="image-caption">ILLUSTRATIVE CONCEPT</span></div>
          <div className="hospitality-summary"><span className="eyebrow">FEATURED INDUSTRY</span><h3>{hospitality.title === 'Hospitality' ? 'A better journey for guests and your team.' : hospitality.title}</h3><p>{hospitality.summary}</p><span className="capability-arrow"><ArrowUpRight size={20}/></span></div>
        </Link>}
        <div className="industry-tiles">{industries.map(solution => {
          const Icon = industryIcons[solution.slug as keyof typeof industryIcons] || BriefcaseBusiness;
          return <Link to={`/solutions/${solution.slug}`} key={solution.slug} className={`industry-tile industry-${solution.slug}`} data-reveal><span className="capability-icon"><Icon size={25} strokeWidth={1.6} /></span><h3>{solution.title}</h3><p>{solution.summary}</p><ArrowUpRight className="tile-arrow" size={19} /></Link>;
        })}</div>
      </div>
    </div></section>

    <section className="home-process section container"><div className="section-top" data-reveal><div className="section-title"><span className="eyebrow">HOW WE WORK</span><h2>A clear path. From idea to impact.</h2></div><p>Select a step to see how we help your business move forward.</p></div><ApproachExplorer /></section>

    <section className="home-cta container"><div><span className="eyebrow">LET’S MOVE FORWARD</span><h2>What could work better in your business?</h2><p>Let’s find the right next step together.</p></div><button className="button white-button" onClick={() => open()}>Book a Consultation <ArrowUpRight size={18} /></button></section>
  </div>;
}
