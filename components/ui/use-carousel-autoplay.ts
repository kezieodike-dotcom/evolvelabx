import { useEffect, useState, type FocusEvent, type RefObject } from 'react';
import type { UseEmblaCarouselType } from 'embla-carousel-react';
import { useInView, useReducedMotion } from 'motion/react';

export function useCarouselAutoplay(
  api: UseEmblaCarouselType[1],
  region: RefObject<HTMLDivElement | null>,
  delay: number,
) {
  const visible = useInView(region, { amount: 0.25 });
  const reducedMotion = !!useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [snapCount, setSnapCount] = useState(0);

  useEffect(() => {
    const update = () => setPageVisible(!document.hidden);
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  useEffect(() => {
    if (!api) return;
    const update = () => setSnapCount(api.scrollSnapList().length);
    const startDrag = () => setDragging(true);
    const endDrag = () => setDragging(false);
    update();
    api.on('reInit', update).on('pointerDown', startDrag).on('pointerUp', endDrag);
    return () => { api.off('reInit', update).off('pointerDown', startDrag).off('pointerUp', endDrag); };
  }, [api]);

  useEffect(() => {
    if (!api || snapCount < 2 || !visible || !pageVisible || reducedMotion || paused || focused || dragging) return;
    const timer = window.setInterval(() => {
      if (api.canScrollNext()) api.scrollNext();
      else api.scrollTo(0, true);
    }, delay);
    return () => window.clearInterval(timer);
  }, [api, snapCount, visible, pageVisible, reducedMotion, paused, focused, dragging, delay]);

  return {
    canScroll: snapCount > 1,
    reducedMotion,
    paused,
    togglePaused: () => setPaused(value => !value),
    onFocus: () => setFocused(true),
    onBlur: (event: FocusEvent<HTMLDivElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
    },
  };
}
