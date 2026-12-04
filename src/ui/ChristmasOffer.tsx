import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import AutoScroll from 'embla-carousel-auto-scroll';
import { useInView } from 'motion/react';
import customAppImage from '../assets/images/apps/custom.webp';
import { projectContact } from '../../shared/project-plans.mjs';
import { christmasOfferPath } from '../../shared/metadata.mjs';
import { HomeMobileApps } from './HomeMobileApps';
import type { publicApps } from '../siteContent';
import { HeroVideoBackground } from './HeroVideoBackground';
import { SiteLink } from './SiteLink';
import './christmas-offer.css';

const christmasMessage = "Hello! I'd like to start a project this Christmas and get a quote with the 50% discount.";
const whatsappLink = `https://wa.me/${projectContact.phone.replace(/\D/g, '')}?text=${encodeURIComponent(christmasMessage)}`;

const startsAt = Date.parse('2026-12-04T00:00:00+01:00');
const endsAt = Date.parse('2026-12-29T00:00:00+01:00');

function useOfferClock(showSeconds = false) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let timer: number;
    function refresh() {
      const time = Date.now();
      setNow(time);
      window.clearTimeout(timer);
      if (time >= endsAt) return;
      const next = time < startsAt ? startsAt : showSeconds ? time + 1000 - time % 1000 : endsAt;
      timer = window.setTimeout(refresh, Math.min(next - time, 2_147_483_647));
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [showSeconds]);
  return now;
}

function countdownUnits(now: number) {
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return [
    ['Days', Math.floor(remaining / 86400)],
    ['Hours', Math.floor(remaining / 3600) % 24],
    ['Minutes', Math.floor(remaining / 60) % 60],
    ['Seconds', remaining % 60],
  ] as const;
}

export function ChristmasAnnouncement({ inert }: { inert: boolean }) {
  const now = useOfferClock();
  if (now < startsAt || now >= endsAt) return null;
  return <aside aria-label="Christmas offer" inert={inert}>
    <SiteLink to={christmasOfferPath} className="christmas-announcement">
      <strong>50% off this Christmas</strong>
      <span className="christmas-announcement-details">Get your project at half the cost, 4–28 December.</span>
      <span className="christmas-announcement-deadline">Ends 28 Dec</span>
      <ArrowRight size={15} aria-hidden="true" />
    </SiteLink>
  </aside>;
}

const projectIdeas = [
  { slug: 'online-store', title: 'An online store', description: 'Let shoppers browse products, place orders, and pay online.' },
  { slug: 'custom', path: '/apps/custom', image: customAppImage, title: 'A custom app', description: 'Build a mobile app around the tasks your customers or team do every day.' },
  { slug: 'school', title: 'A school portal', description: 'Give families one place to check results, attendance, and fees.' },
  { slug: 'inventory', title: 'An inventory system', description: 'See what’s in stock, where it moved, and when to reorder.' },
  { slug: 'hotel', title: 'A hotel booking site', description: 'Let guests explore rooms, check availability, and book directly.' },
  { slug: 'logistics', title: 'A delivery platform', description: 'Connect dispatchers, drivers, and customers from pickup to delivery.' },
];

function ChristmasProjects({ offerActive }: { offerActive: boolean }) {
  const region = useRef<HTMLDivElement>(null);
  const visible = useInView(region, { amount: 0.25 });
  const [viewport] = useEmblaCarousel({
    align: 'start', loop: true, dragFree: true,
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } },
  }, [AutoScroll({
    active: visible, speed: 0.45, startDelay: 0,
    stopOnMouseEnter: true, stopOnInteraction: false,
    breakpoints: { '(prefers-reduced-motion: reduce)': { active: false } },
  })]);

  return <section className="christmas-projects section" aria-labelledby="christmas-projects-title" aria-roledescription="carousel">
    <div className="container" ref={region}>
      <h2 id="christmas-projects-title">What would you like to build?</h2>
      <div className="christmas-project-viewport" ref={viewport}>
        <div className="christmas-project-track">
          {projectIdeas.map(({ slug, path, image, title, description }) =>
            <SiteLink key={slug} to={path ?? `/projects/${slug}`}>
              <img src={image ?? `/media/project-previews/${slug}/website.webp`} alt="" width="640" height="400" loading="lazy" />
              <h3>{title} <ArrowRight size={18} aria-hidden="true" /></h3>
              <p>{description}</p>
            </SiteLink>
          )}
        </div>
      </div>
      {offerActive && <a className="button primary christmas-project-start" href={whatsappLink}>Start project <ArrowRight size={18} aria-hidden="true" /></a>}
    </div>
  </section>;
}

export function ChristmasOfferPage({ onEnquiry, apps }: { onEnquiry: () => void; apps: ReturnType<typeof publicApps> }) {
  const now = useOfferClock(true);
  const active = now >= startsAt && now < endsAt;

  return <>
    <section className="christmas-offer" data-page-hero>
      <HeroVideoBackground src="/media/christmas/christmas-ornaments.mp4" poster="/media/christmas/christmas-ornaments.webp" />
      <div className="container">
        <div className="christmas-offer-copy">
          <p className="christmas-offer-date">Christmas offer · 4–28 December 2026</p>
          <h1>{now >= endsAt ? 'Our Christmas offer has ended.' : 'Your next project at half the cost.'}</h1>
          <p>{active ? 'Tell us what you want to build and request a project quote with 50% off this Christmas.' : now < startsAt ? 'Our 50% Christmas discount starts on 4 December 2026.' : 'The 50% project discount closed on 28 December 2026.'}</p>
          {active && <a className="button christmas-offer-cta" href={whatsappLink}>
            Start project <ArrowRight aria-hidden="true" />
          </a>}
        </div>
      </div>
    </section>
    {active && <section className="christmas-offer-clock" aria-labelledby="christmas-countdown-title">
      <div className="container christmas-countdown-layout">
        <div>
          <h2 id="christmas-countdown-title">Time left to get 50% off</h2>
          <p>Ends 28 December at 11:59 pm Lagos time (WAT).</p>
        </div>
        <div role="timer" aria-label="Time remaining" className="christmas-offer-units">
          {countdownUnits(now).map(([label, value]) => <div key={label}><strong>{String(value).padStart(2, '0')}</strong><span>{label}</span></div>)}
        </div>
      </div>
    </section>}
    <ChristmasProjects offerActive={active} />
    <HomeMobileApps apps={apps} title="We build mobile apps" />
    {active && <section className="container section christmas-brief">
      <div>
        <h2>How to request your Christmas quote</h2>
        <button className="text-link" type="button" onClick={onEnquiry}>Send your project brief <ArrowRight size={18} aria-hidden="true" /></button>
      </div>
      <ol>
        <li><h3>Describe your project</h3><p>Tell us who will use it, what they need to do, and when you’d like to launch.</p></li>
        <li><h3>Send it by 28 December</h3><p>Use the quote form on this page to send your brief while the 50% offer is open.</p></li>
        <li><h3>Review your quote</h3><p>We’ll follow up to discuss the scope, delivery timeline, and discounted project cost. <SiteLink className="text-link" to="/terms">Read the terms</SiteLink></p></li>
      </ol>
    </section>}
    {active && <section className="christmas-closing" aria-labelledby="christmas-closing-title">
      <div className="container christmas-closing-inner">
        <div>
          <h2 id="christmas-closing-title">Start your project at half the cost.</h2>
          <p>Tell us what you’d like to build on WhatsApp by 28 December.</p>
        </div>
        <a className="button primary" href={whatsappLink}>Start project <ArrowRight aria-hidden="true" /></a>
      </div>
    </section>}
  </>;
}
