import { useId, useRef, type KeyboardEvent } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { domAnimation, LazyMotion, useInView } from 'motion/react';
import * as motion from 'motion/react-m';
import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import { SiteLink } from '@/src/ui/SiteLink';
import { useCarouselAutoplay } from './use-carousel-autoplay';
import './services-card.css';

export interface Service {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: string;
  image?: string;
}

const advanceDelay = 4000;

export function ServiceCarousel({ services }: { services: Service[] }) {
  const region = useRef<HTMLDivElement>(null);
  const trackId = useId();
  const inView = useInView(region, { once: true, amount: 0.15 });
  const [viewport, api] = useEmblaCarousel({ align: 'start', loop: true });
  const { canScroll, reducedMotion, paused, togglePaused, onFocus, onBlur } = useCarouselAutoplay(api, region, advanceDelay);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!api || !canScroll || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft') api.scrollPrev(reducedMotion);
    else api.scrollNext(reducedMotion);
  }

  return <LazyMotion features={domAnimation} strict><div ref={region} className="service-carousel" role="group" aria-label="Industry software" aria-roledescription="carousel" tabIndex={canScroll ? 0 : undefined}
    onKeyDown={onKeyDown} onFocus={onFocus} onBlur={onBlur}>
    {canScroll && !reducedMotion && <button type="button" className="button subtle service-carousel-access-control"
      aria-controls={trackId} onClick={togglePaused}>
      {paused ? 'Play automatic scrolling' : 'Pause automatic scrolling'}
    </button>}
    <div className="service-carousel-viewport" id={trackId} ref={viewport}>
      <div className="service-carousel-track">
        {services.map(({ href, title, description, icon: Icon, tone, image }, index) =>
          <div key={href} className="service-carousel-slide" role="group" aria-roledescription="slide"
            aria-label={`${index + 1} of ${services.length}`}>
            <motion.div className="service-card-reveal" initial={false}
              animate={reducedMotion || inView ? { opacity: 1, y: 0 } : { opacity: 0.7, y: 14 }}
              transition={{ duration: reducedMotion ? 0 : 0.36, delay: reducedMotion ? 0 : Math.min(index, 3) * 0.06 }}>
              <SiteLink to={href} className={`industry-tile ${tone}`}>
                <div className="service-card-media">
                  {image && <img src={image} alt="" width={800} height={480} loading="lazy" decoding="async" />}
                  <span className="capability-icon"><Icon size={24} strokeWidth={1.65} aria-hidden="true" /></span>
                </div>
                <div className="service-card-copy">
                  <h3>{title}</h3>
                  <p>{description}</p>
                  <ArrowUpRight className="tile-arrow" size={19} aria-hidden="true" />
                </div>
              </SiteLink>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  </div></LazyMotion>;
}
