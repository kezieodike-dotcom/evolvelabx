import { useEffect, useState } from 'react';

export function HeroVideoBackground({ src, poster, posterClassName }: { src: string; poster: string; posterClassName?: string }) {
  const [allowMotion, setAllowMotion] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setAllowMotion(!preference.matches);
    update();
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  return <div className="software-hero-media" aria-hidden="true">
    <img src={poster} className={posterClassName} alt="" width={960} height={540} fetchPriority="high" />
    {allowMotion && !failed && <video src={src} poster={poster} autoPlay muted playsInline onError={() => setFailed(true)} />}
  </div>;
}
