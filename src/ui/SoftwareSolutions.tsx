import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Hotel, Landmark, Pause, Play, ShoppingBasket } from 'lucide-react';
import type { EnquiryOptions } from './Enquiry';
import { SiteLink as Link } from './SiteLink';

export const softwareSolutionsPath = '/software-solutions';

const sectors = [
  {
    id: 'hospitality', headline: 'hotels', title: 'Hotels & hospitality', Icon: Hotel,
    description: 'Connect the front desk and back office so teams can see room availability, manage guest requests and coordinate handovers.',
    examples: ['Direct booking and reservations', 'Guest profiles and check-in', 'Housekeeping and property dashboards'],
  },
  {
    id: 'retail', headline: 'supermarkets', title: 'Supermarkets & retail', Icon: ShoppingBasket,
    description: 'Bring sales and stock records together so staff can track inventory, replenish shelves and compare performance across locations.',
    examples: ['Point-of-sale and payment integrations', 'Stock control and purchasing', 'Multi-store sales reporting'],
  },
  {
    id: 'finance', headline: 'banks', title: 'Banks & financial services', Icon: Landmark,
    description: 'Build customer-facing and internal tools that integrate with existing banking systems and support your access controls and audit requirements.',
    examples: ['Digital onboarding and document workflows', 'Role-based approvals and audit trails', 'Reconciliation and operational reporting'],
  },
  {
    id: 'business', headline: 'companies', title: 'Companies & organizations', Icon: BriefcaseBusiness,
    description: 'Replace spreadsheet handoffs and repetitive tasks with tools that capture information once and give each team a clear view of its work.',
    examples: ['Staff and customer portals', 'Procurement and approval workflows', 'System integrations and dashboards'],
  },
];

// Spotlight clips are sourced from Pexels (7820465, 8420776, 6276983 and 7804844).
export function SoftwareSpotlight() {
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [step, setStep] = useState(0);
  const [allowMotion, setAllowMotion] = useState(false);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [failedStep, setFailedStep] = useState<number>();
  const index = Math.min(step, sectors.length - 1);
  const sector = sectors[index];
  const media = `/media/software/spotlight/${allowMotion ? sector.id : sectors[0].id}`;
  const failed = index === failedStep;
  const running = allowMotion && inView && !hovered && !focused && step < sectors.length;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setAllowMotion(!preference.matches);
    update();
    preference.addEventListener('change', update);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.15 });
    if (section.current) observer.observe(section.current);
    return () => {
      preference.removeEventListener('change', update);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!running || !failed) return;
    const timer = window.setTimeout(() => setStep(current => current === step ? current + 1 : current), 4000);
    return () => window.clearTimeout(timer);
  }, [failed, running, step]);

  useEffect(() => {
    const clip = video.current;
    if (!clip) return;
    if (running) void clip.play().catch(error => {
      if (error.name === 'NotAllowedError') setFailedStep(step);
    });
    else clip.pause();
  }, [allowMotion, running, step]);

  return <section ref={section} className="software-spotlight" aria-labelledby="software-spotlight-title"
    onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
    onPointerLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
    <div className="software-hero-media" aria-hidden="true" key={media}>
      <img src={`${media}.webp`} width={960} height={540} alt="" loading="lazy" />
      {allowMotion && !failed && <video ref={video} src={`${media}.mp4`} poster={`${media}.webp`}
        muted playsInline preload="none" onError={() => setFailedStep(step)}
        onEnded={() => setStep(current => current === step && current < sectors.length ? current + 1 : current)} />}
    </div>
    <div className="container software-spotlight-copy">
      <span className="eyebrow">SOFTWARE SOLUTIONS</span>
      <h2 id="software-spotlight-title" aria-label="Custom software for your industry">
        Custom software for <span className="software-spotlight-tail">{allowMotion ? sector.headline : 'your industry'}</span>
      </h2>
      <p>Connect bookings, inventory, onboarding and daily operations with software built for the way your team works.</p>
      <Link to={softwareSolutionsPath} className="button software-hero-cta">Explore software solutions <ArrowUpRight aria-hidden="true" /></Link>
    </div>
  </section>;
}

const poster = '/media/software/industry-software.webp';

function IndustryBackground() {
  const video = useRef<HTMLVideoElement>(null);
  const [allowMotion, setAllowMotion] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setAllowMotion(!preference.matches);
      if (preference.matches) setPlaying(false);
    };
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  function togglePlayback() {
    const media = video.current;
    if (!media) return;
    if (media.paused) void media.play().catch(() => setPlaying(false));
    else media.pause();
  }

  return <>
    <div className="software-hero-media" aria-hidden="true">
      <img src={poster} alt="" width={960} height={540} fetchPriority="high" />
      {allowMotion && !failed && <video ref={video} src="/media/software/industry-software.mp4"
        poster={poster} autoPlay muted loop playsInline onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)} onError={() => setFailed(true)} />}
    </div>
    {allowMotion && !failed && <button type="button" className="software-video-control"
      aria-label={playing ? 'Pause background video' : 'Play background video'} onClick={togglePlayback}>
      {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
    </button>}
  </>;
}

export function SoftwareSolutions({ open }: { open: (options?: EnquiryOptions) => void }) {
  return <>
    <section className="software-hero page-hero" aria-labelledby="software-page-title">
      <IndustryBackground />
      <div className="container software-hero-copy">
        <span className="eyebrow">INDUSTRY SOFTWARE SOLUTIONS</span>
        <h1 id="software-page-title">Software built around how you work.</h1>
        <p>Custom applications and integrations for hotels, supermarkets, banks and organizations. Connect daily operations without losing the tools your team relies on.</p>
        <button type="button" className="button software-hero-cta" onClick={() => open({ interest: 'software' })}>
          Discuss your software project <ArrowUpRight aria-hidden="true" />
        </button>
      </div>
    </section>
    <section className="section container software-industries" aria-labelledby="software-industries-title">
      <div className="section-title">
        <h2 id="software-industries-title">What we build for each industry</h2>
        <p>Start with the workflows that matter most. We can build a new application or connect the systems you already use.</p>
      </div>
      <div className="software-industries-grid">
        {sectors.map(({ id, title, Icon, description, examples }) => <article key={id} className={`software-sector software-sector-${id}`}>
          <Icon size={28} strokeWidth={1.65} aria-hidden="true" />
          <h3>{title}</h3>
          <p>{description}</p>
          <ul>{examples.map(example => <li key={example}>{example}</li>)}</ul>
        </article>)}
      </div>
    </section>
  </>;
}
