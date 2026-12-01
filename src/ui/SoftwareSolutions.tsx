import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { projects as projectCatalog } from '../../shared/projects.mjs';
import { HeroVideoBackground } from './HeroVideoBackground';
import { ProjectShowcase } from './ProjectShowcase';
import type { EnquiryOptions } from './Enquiry';
import { SoftwareProjectEntry } from './SoftwareProjectEntry';
import { SiteLink as Link } from './SiteLink';

export const softwareSolutionsPath = '/software-solutions';

const sectors = [
  { id: 'hospitality', headline: 'hotels' },
  { id: 'retail', headline: 'supermarkets' },
  { id: 'finance', headline: 'banks' },
  { id: 'business', headline: 'companies' },
];

const spotlightSlideDuration = 3000;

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
  const sector = sectors[step];
  const media = `/media/software/spotlight/${allowMotion ? sector.id : sectors[0].id}`;
  const failed = step === failedStep;
  const running = allowMotion && inView && !hovered && !focused;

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
    if (!running || step === sectors.length - 1) return;
    const timer = window.setTimeout(() => setStep(step + 1), spotlightSlideDuration);
    return () => window.clearTimeout(timer);
  }, [running, step]);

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
        muted playsInline preload="none" onError={() => setFailedStep(step)} />}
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

export function SoftwareSolutions({ open, projects }: { open: (options?: EnquiryOptions) => void; projects: typeof projectCatalog }) {
  return <>
    <section className="software-hero page-hero" aria-labelledby="software-page-title">
      <HeroVideoBackground src="/media/software/industry-software.mp4" poster="/media/software/industry-software.webp" />
      <div className="container software-hero-copy">
        <span className="eyebrow">INDUSTRY SOFTWARE SOLUTIONS</span>
        <h1 id="software-page-title">Software built around how you work.</h1>
        <p>Custom applications and integrations for hotels, supermarkets, banks and organizations. Connect daily operations without losing the tools your team relies on.</p>
        <button type="button" className="button software-hero-cta" onClick={() => open({ interest: 'software' })}>
          Discuss your software project <ArrowUpRight aria-hidden="true" />
        </button>
        <SoftwareProjectEntry className="button software-hero-cta software-onboarding-cta" />
      </div>
    </section>
    <ProjectShowcase open={open} projects={projects} catalog asPage={false} />
  </>;
}
