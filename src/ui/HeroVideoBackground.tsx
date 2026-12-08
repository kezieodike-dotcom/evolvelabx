import { useEffect, useRef, useState } from 'react';

export function HeroVideoBackground({ src, poster, posterClassName }: { src: string; poster: string; posterClassName?: string }) {
  const [allowMotion, setAllowMotion] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string>();
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setAllowMotion(!preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const clip = video.current;
    if (!clip) return;
    clip.defaultMuted = true;
    clip.muted = true;
    let visible = false;
    let disposed = false;
    const retry = () => {
      if (visible && !document.hidden && clip.paused && !clip.ended) {
        void clip.play().catch((error: DOMException) => {
          if (!disposed && error.name === 'NotAllowedError') {
            document.addEventListener('pointerup', retry);
            document.addEventListener('keydown', retry);
          }
        });
      }
    };
    const syncPlayback = () => {
      if (visible && !document.hidden) retry();
      else clip.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(clip);
    document.addEventListener('visibilitychange', syncPlayback);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener('visibilitychange', syncPlayback);
      document.removeEventListener('pointerup', retry);
      document.removeEventListener('keydown', retry);
    };
  }, [allowMotion, src, failedSrc]);

  return <div className="software-hero-media" aria-hidden="true">
    <img src={poster} className={posterClassName} alt="" width={960} height={540} fetchPriority="high" />
    {allowMotion && failedSrc !== src && <video key={src} ref={video} src={src} poster={poster} preload="metadata" muted playsInline onError={() => setFailedSrc(src)} />}
  </div>;
}
