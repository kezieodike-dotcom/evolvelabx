import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { domAnimation, LazyMotion, useReducedMotion } from 'motion/react';
import { div as MotionDiv } from 'motion/react-m';
import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SiteLink } from '@/src/ui/SiteLink';
import { useCarouselAutoplay } from './use-carousel-autoplay';
import './integration-showcase.css';

type ShowcaseItem = { href: string; title: string; description: string; icon: LucideIcon };
type ShowcaseGroup = { id: string; title?: string; items: ShowcaseItem[] };

interface IntegrationShowcaseProps {
  id: string;
  title: string;
  subtitle: string;
  illustrationSrc: string;
  groups: ShowcaseGroup[];
  action?: ReactNode;
  className?: string;
  footer?: ReactNode;
  asPage?: boolean;
  paginate?: boolean;
}

function ShowcasePages({ groups, renderGroup }: { groups: ShowcaseGroup[]; renderGroup: (group: ShowcaseGroup) => ReactNode }) {
  const region = useRef<HTMLDivElement>(null);
  const [viewport, api] = useEmblaCarousel({ align: 'start', loop: true });
  const [activePage, setActivePage] = useState(0);
  const viewportId = useId();
  const { canScroll, reducedMotion, paused, togglePaused, onFocus, onBlur } = useCarouselAutoplay(api, region, 8000);

  useEffect(() => {
    if (!api) return;
    const selectPage = () => setActivePage(api.selectedScrollSnap());
    selectPage();
    api.on('select', selectPage).on('reInit', selectPage);
    return () => { api.off('select', selectPage).off('reInit', selectPage); };
  }, [api]);

  return <div ref={region} className="integration-pages" role="group" aria-label="Project pages"
    aria-roledescription="carousel" tabIndex={canScroll ? 0 : undefined} onFocus={onFocus} onBlur={onBlur}
    onKeyDown={event => {
      if (!api || !canScroll || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') api.scrollPrev(reducedMotion);
      else api.scrollNext(reducedMotion);
    }}>
    {canScroll && !reducedMotion && <button type="button" className="button subtle integration-pages-access-control"
      aria-controls={viewportId} onClick={togglePaused}>{paused ? 'Play project slides' : 'Pause project slides'}</button>}
    <div className="integration-pages-viewport" id={viewportId} ref={viewport}>
      <div className="integration-pages-track">
        {groups.map((group, index) => <div key={group.id} className="integration-pages-slide"
          role="group" aria-roledescription="slide" aria-label={`Page ${index + 1} of ${groups.length}`}
          inert={index !== activePage}>
          {renderGroup(group)}
        </div>)}
      </div>
    </div>
  </div>;
}

export function IntegrationShowcase({ id, title, subtitle, illustrationSrc, groups, action, className, footer, asPage = false, paginate = false }: IntegrationShowcaseProps) {
  const headingId = useId();
  const reducedMotion = useReducedMotion();
  const Heading = asPage ? 'h1' : 'h2';
  const GroupHeading = asPage ? 'h2' : 'h3';
  const ItemHeading = asPage || paginate ? 'h3' : 'h4';

  function renderGroup(group: ShowcaseGroup) {
    return <div className="integration-showcase-group" key={group.id}>
      {group.title && <GroupHeading className="integration-showcase-group-title">{group.title}</GroupHeading>}
      <div className="integration-showcase-grid">
        {group.items.map(({ href, title, description, icon: Icon }, index) => (
          <MotionDiv key={href} className="integration-showcase-item" data-tone={index % 6}
            initial={reducedMotion ? false : { opacity: 0.85, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            transition={{ duration: reducedMotion ? 0 : 0.26, delay: reducedMotion ? 0 : (index % 3) * 0.05 }}>
            <SiteLink to={href}>
              <span className="capability-icon"><Icon size={22} strokeWidth={1.7} aria-hidden="true" /></span>
              <div><ItemHeading className="integration-showcase-item-title">{title}</ItemHeading><p>{description}</p></div>
              <ArrowUpRight className="integration-showcase-arrow" size={17} aria-hidden="true" />
            </SiteLink>
          </MotionDiv>
        ))}
      </div>
    </div>;
  }

  return <section id={id} className={cn('section integration-showcase', className)} aria-labelledby={headingId}>
    <div className="container">
      <div data-page-hero={asPage || undefined} className="integration-showcase-header">
        <div>
          <Heading id={headingId}>{title}</Heading>
          <p>{subtitle}</p>
          {action}
        </div>
        <img src={illustrationSrc} alt="" width={800} height={480} loading="lazy" decoding="async" />
      </div>
      <LazyMotion features={domAnimation} strict>
        {paginate ? <ShowcasePages groups={groups} renderGroup={renderGroup} /> : groups.map(renderGroup)}
      </LazyMotion>
      {footer && <div className="integration-showcase-footer">{footer}</div>}
    </div>
  </section>;
}
