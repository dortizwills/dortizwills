import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { assetUrl } from '@/lib/assetUrl';
import finish from '@/assets/santa-cruz-finish.png.asset.json';
import race01 from '@/assets/santa-cruz-race-pov-01.jpeg.asset.json';
import race02 from '@/assets/santa-cruz-race-pov-02.jpeg.asset.json';
import race03 from '@/assets/santa-cruz-race-pov-03.jpeg.asset.json';
import race04 from '@/assets/santa-cruz-race-pov-04.jpeg.asset.json';
import race05 from '@/assets/santa-cruz-race-pov-05.jpeg.asset.json';
import race06 from '@/assets/santa-cruz-race-pov-06.jpeg.asset.json';
import race07 from '@/assets/santa-cruz-race-pov-07.jpeg.asset.json';
import race08 from '@/assets/santa-cruz-race-pov-08.jpeg.asset.json';

const photos = [
  { src: finish.url, alt: 'Daniel crossing the finish line at the Santa Cruz Half Marathon', caption: 'Crossing the finish line', objectPosition: 'center top' },
  { src: race01.url, alt: 'Daniel and a friend smiling together during the race', caption: 'Sharing the miles' },
  { src: race02.url, alt: 'Daniel taking a selfie with other runners behind him on the course', caption: 'Out on the course' },
  { src: race03.url, alt: 'Daniel and a supporter smiling near the race course', caption: 'Race-day encouragement' },
  { src: race04.url, alt: 'Daniel at the Santa Cruz Beach Boardwalk after the race', caption: 'Santa Cruz Beach Boardwalk' },
  { src: race05.url, alt: 'Daniel celebrating with his finisher medal', caption: 'A finish worth celebrating' },
  { src: race06.url, alt: 'Daniel pointing to his name on the race finisher wall', caption: 'Finding my name on the finisher wall' },
  { src: race07.url, alt: 'Daniel celebrating with his medal at the Santa Cruz finish area', caption: 'Finisher medal at the beach' },
  { src: race08.url, alt: 'Daniel celebrating beneath the finish-line sign', caption: 'The finish-line feeling' },
];

const RacePhotoGallery = () => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isInteracting, setIsInteracting] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setIsPlaying(false);
  }, []);

  const showPhoto = useCallback((index: number, manual = false) => {
    const nextIndex = (index + photos.length) % photos.length;
    const viewport = viewportRef.current;
    const slide = viewport?.children[nextIndex] as HTMLElement | undefined;
    if (viewport && slide) {
      const left = viewport.scrollLeft + slide.getBoundingClientRect().left - viewport.getBoundingClientRect().left;
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      viewport.scrollTo({ left, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
    setActiveIndex(nextIndex);
    if (manual) setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (!isPlaying || isInteracting) return;
    const timer = window.setInterval(() => showPhoto(activeIndex + 1), 4500);
    return () => window.clearInterval(timer);
  }, [activeIndex, isInteracting, isPlaying, showPhoto]);

  const updateActivePhoto = () => {
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => {
      const viewport = viewportRef.current;
      if (!viewport) return;
      const viewportLeft = viewport.getBoundingClientRect().left;
      const slides = Array.from(viewport.children) as HTMLElement[];
      const closest = slides.reduce((best, slide, index) => {
        const distance = Math.abs(slide.getBoundingClientRect().left - viewportLeft);
        return distance < best.distance ? { index, distance } : best;
      }, { index: 0, distance: Number.POSITIVE_INFINITY });
      setActiveIndex(closest.index);
    }, 120);
  };

  useEffect(() => () => {
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
  }, []);

  return (
    <section
      className="mt-10 w-full min-w-0"
      aria-label="Race day photo gallery"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsInteracting(true)}
      onMouseLeave={() => setIsInteracting(false)}
      onFocusCapture={() => setIsInteracting(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsInteracting(false);
      }}
      onTouchStart={() => setIsPlaying(false)}
    >
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-xl font-medium text-editorial-fg">Race day, from my perspective</h3>
          <p className="mt-1 text-sm text-editorial-muted">Scroll through nine moments from the course and finish.</p>
        </div>
        <span className="shrink-0 text-xs font-semibold text-editorial-muted" aria-live="polite">
          {activeIndex + 1} / {photos.length}
        </span>
      </div>

      <div
        ref={viewportRef}
        className="scrollbar-hide flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain"
        onScroll={updateActivePhoto}
      >
        {photos.map((photo, index) => (
          <figure
            key={photo.src}
            className="w-[88%] shrink-0 snap-start sm:w-[72%]"
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${photos.length}`}
          >
            <div className="aspect-[4/3] overflow-hidden rounded-lg border border-editorial-line bg-editorial-media">
              <img
                src={assetUrl(photo.src)}
                alt={photo.alt}
                className="h-full w-full object-cover"
                style={{ objectPosition: photo.objectPosition ?? 'center' }}
                loading={index < 2 ? 'eager' : 'lazy'}
              />
            </div>
            <figcaption className="mt-3 text-sm text-editorial-muted">{photo.caption}</figcaption>
          </figure>
        ))}
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => showPhoto(activeIndex - 1, true)}
            className="rounded-full border border-editorial-line bg-editorial-card p-2 text-editorial-fg transition-colors hover:bg-editorial-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent"
            aria-label="Previous race photo"
          >
            <ArrowLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => showPhoto(activeIndex + 1, true)}
            className="rounded-full border border-editorial-line bg-editorial-card p-2 text-editorial-fg transition-colors hover:bg-editorial-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent"
            aria-label="Next race photo"
          >
            <ArrowRight size={18} />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((playing) => !playing)}
            className="ml-1 inline-flex items-center gap-2 rounded-full border border-editorial-line bg-editorial-card px-3 py-2 text-xs font-semibold text-editorial-fg transition-colors hover:bg-editorial-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent"
            aria-label={isPlaying ? 'Pause automatic scrolling' : 'Resume automatic scrolling'}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
        </div>
        <div className="hidden items-center gap-1.5 sm:flex" aria-label="Choose a race photo">
          {photos.map((photo, index) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => showPhoto(index, true)}
              className={`h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent ${index === activeIndex ? 'w-5 bg-editorial-accent' : 'w-2 bg-editorial-line'}`}
              aria-label={`Show photo ${index + 1}: ${photo.caption}`}
              aria-current={index === activeIndex ? 'true' : undefined}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default RacePhotoGallery;
