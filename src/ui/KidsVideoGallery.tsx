import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import AutoScroll from 'embla-carousel-auto-scroll';
import { Play } from 'lucide-react';

const lessons = [
  { id: 'aHSMF1PIvB8', creator: 'Stick Theory', title: 'A Tiny Robot’s Big Heart' },
  { id: 'nYUqV1rjAdo', creator: 'Nimvello Studio', title: 'Ember & the Mystery Notes' },
  { id: 'lsviiSpvVP0', creator: 'AimalVerse', title: 'Pip & the Fallen Star' },
  { id: 'hLDUfKsWsh0', creator: 'Wired Visions', title: 'The Boy Who Painted Rain' },
  { id: 'eTAg_1o4XTU', creator: 'Dreamiverse', title: 'A Baby Elephant Finds Its Brave' },
  { id: 'UVCKHNZvfrU', creator: 'Ada', title: 'Write a Story with AI' },
  { id: 'Nlr0Diw_OWk', creator: 'Salma', title: 'The Missing Bird' },
  { id: '7htmmg1ufoE', creator: 'Editorial Arnelú', title: 'Arnelú’s Starship Adventure' },
  { id: 'gKv48oE_s4k', creator: 'Pairless', title: 'The Bird & the Missing Sock' },
  { id: 'M0DG-jxVwMQ', creator: 'बच्चों की प्यारी दुनिया', title: 'The Flying Tortoise' },
  { id: 'pil7DqJeMD4', creator: 'Pamper Fashion', title: 'Bumble’s Magical Hiccups' },
  { id: 'Ea1H0m4Bs3Y', creator: 'VFLIX STUDIOS', title: 'The Golden Mango' },
  { id: 'Mb743q6WjFM', creator: 'TinyEpic Byte', title: 'A Tiny Fox’s Big Rescue' },
  { id: '7oaSl5w72nY', creator: 'TiniBites', title: 'Baby Animals at Snack Time' },
  { id: 'qNmKn_zRcXY', creator: 'TinyEpic Byte', title: 'A Penguin’s 360° Spin' },
  { id: 'FznZFBRfOjI', creator: 'Fly Designs Studio', title: 'A Little Boy with Big Dreams' },
  { id: 'OM9uRE3Qqnk', creator: 'Cine VERSE', title: 'The Little Elephant Explorer' },
  { id: 'sHmn4Mi-Dek', creator: 'AIVibe Official', title: 'Funny Kids AI Animation' },
  { id: 'nTgULpf6qeQ', creator: 'FunnyFurVerse', title: 'Magic Glasses: Onion to Candy?' },
  { id: 'TuNqPhch-bg', creator: '@ঈমানের আলো@', title: 'Mishti’s Tiny Dream House' },
];

export function KidsVideoGallery() {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReduceMotion(preference.matches);
    updatePreference();
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  const [viewport, carousel] = useEmblaCarousel({ loop: true, watchDrag: (_, event) => !(event.target instanceof Element && event.target.closest('iframe')),
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } } }, [
      ...(reduceMotion ? [] : [AutoScroll({ speed: 0.4, startDelay: 0, stopOnInteraction: false, stopOnMouseEnter: false })]),
    ]);
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState<string>();
  const update = useCallback(() => {
    if (!carousel) return;
    setSelected(carousel.selectedScrollSnap());
    setPlaying(undefined);
  }, [carousel]);

  useEffect(() => {
    if (playing || reduceMotion) carousel?.plugins().autoScroll?.stop();
  }, [carousel, playing, reduceMotion]);

  useEffect(() => {
    if (!carousel) return;
    carousel.on('select', update);
    return () => { carousel.off('select', update); };
  }, [carousel, update]);

  return <section className="section kids-videos" id="kids-videos" aria-labelledby="kids-videos-title" aria-roledescription="carousel">
    <div className="container">
      <div className="kids-gallery-heading">
        <div>
          <h2 id="kids-videos-title">AI stories & Shorts</h2>
          <p className="kids-video-note">Parents and teachers: please preview before playing.</p>
        </div>
      </div>
      <div className="kids-video-window" ref={viewport}>
        <div className="kids-video-track">{lessons.map((lesson, index) => <article className="kids-video-slide" key={lesson.id}
          aria-label={lesson.title} inert={index !== selected}>
          <div className="kids-video-frame">
            {playing === lesson.id ? <iframe title={lesson.title}
              src={`https://www.youtube-nocookie.com/embed/${lesson.id}?autoplay=1&playsinline=1`}
              referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen />
              : <button type="button" aria-label={`Play ${lesson.title}`}
                onPointerDown={() => carousel?.plugins().autoScroll?.stop()}
                onFocus={() => carousel?.plugins().autoScroll?.stop()}
                onClick={() => { setPlaying(lesson.id); carousel?.plugins().autoScroll?.stop(); }}>
                <img src={`https://i.ytimg.com/vi/${lesson.id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" width={480} height={270}
                  onError={(event) => { event.currentTarget.src = '/media/kids-studio/shorts.webp'; }} />
                <span><Play fill="currentColor" aria-hidden="true" /></span>
                <b>{lesson.creator}</b>
              </button>}
          </div>
          <div className="kids-video-caption">
            <h3>{lesson.title}</h3>
            <span>{lesson.creator}</span>
          </div>
        </article>)}</div>
      </div>
    </div>
  </section>;
}
