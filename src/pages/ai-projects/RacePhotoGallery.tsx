import { useCallback, useEffect, useRef, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import AutoScroll from 'embla-carousel-auto-scroll';
import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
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
  const hoverRef = useRef(false);
  const focusRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const playingRef = useRef(isPlaying);
  const autoScroll = useRef(AutoScroll({ speed: 0.8, startDelay: 0, playOnInit: false, stopOnInteraction: false, stopOnFocusIn: false }));
  // Sideways trackpad or mouse-wheel swipes move the slides; vertical scrolling still scrolls the page.
  const wheelGestures = useRef(WheelGesturesPlugin());
  const [viewportRef, carousel] = useEmblaCarousel({ loop: true, align: 'start', duration: 25 }, [autoScroll.current, wheelGestures.current]);
  const [activeIndex, setActiveIndex] = useState(0);

  const syncMotion = useCallback(() => {
    if (playingRef.current && !hoverRef.current && !focusRef.current) autoScroll.current.play();
    else autoScroll.current.stop();
  }, []);

  useEffect(() => {
    playingRef.current = isPlaying;
    if (carousel) syncMotion();
  }, [carousel, isPlaying, syncMotion]);

  useEffect(() => {
    if (!carousel) return;
    const updateSelection = () => setActiveIndex(carousel.selectedScrollSnap());
    updateSelection();
    carousel.on('select', updateSelection).on('reInit', updateSelection).on('settle', syncMotion);
    return () => {
      carousel.off('select', updateSelection).off('reInit', updateSelection).off('settle', syncMotion);
    };
  }, [carousel, syncMotion]);

  const navigate = (direction: 'previous' | 'next' | number) => {
    if (!carousel) return;
    autoScroll.current.stop();
    if (direction === 'previous') carousel.scrollPrev();
    else if (direction === 'next') carousel.scrollNext();
    else carousel.scrollTo(direction);
  };

  return (
    <section
      className="mt-10 w-full min-w-0"
      aria-label="Race day photo gallery"
      aria-roledescription="carousel"
      onMouseEnter={() => { hoverRef.current = true; syncMotion(); }}
      onMouseLeave={() => { hoverRef.current = false; syncMotion(); }}
      onFocusCapture={(event) => {
        // Keyboard navigation pauses motion; mouse clicks resume when the pointer leaves.
        focusRef.current = event.target.matches(':focus-visible');
        syncMotion();
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) { focusRef.current = false; syncMotion(); }
      }}
    >
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-xl font-medium text-editorial-fg">Race day, from my perspective</h3>
        </div>
        <span className="shrink-0 text-xs font-semibold text-editorial-muted" aria-live={isPlaying ? 'off' : 'polite'}>
          {activeIndex + 1} / {photos.length}
        </span>
      </div>

      <div ref={viewportRef} className="overflow-hidden" data-race-viewport>
        <div className="-ml-4 flex touch-pan-y" data-race-track>
          {photos.map((photo, index) => (
            <figure
              key={photo.src}
              className="min-w-0 flex-[0_0_88%] pl-4 sm:flex-[0_0_72%]"
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${photos.length}`}
            >
              <div className="aspect-[4/3] overflow-hidden rounded-lg border border-editorial-line bg-editorial-media">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  className="h-full w-full object-cover"
                  style={{ objectPosition: photo.objectPosition ?? 'center' }}
                  loading="eager"
                  draggable={false}
                />
              </div>
              <figcaption className="mt-3 text-sm text-editorial-muted">{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => navigate('previous')} className="rounded-full" aria-label="Previous race photo" title="Previous race photo">
            <ArrowLeft />
          </Button>
          <Button variant="outline" size="icon" onClick={() => navigate('next')} className="rounded-full" aria-label="Next race photo" title="Next race photo">
            <ArrowRight />
          </Button>
          <Button variant="outline" size="icon" onClick={() => setIsPlaying((playing) => !playing)} className="ml-1 rounded-full" aria-label={isPlaying ? 'Pause automatic scrolling' : 'Resume automatic scrolling'} title={isPlaying ? 'Pause automatic scrolling' : 'Resume automatic scrolling'}>
            {isPlaying ? <Pause /> : <Play />}
          </Button>
        </div>
        <div className="hidden items-center gap-1.5 sm:flex" aria-label="Choose a race photo">
          {photos.map((photo, index) => (
            <Button
              variant="ghost"
              size="icon"
              key={photo.src}
              onClick={() => navigate(index)}
              className="h-8 w-5 p-0 hover:bg-editorial-soft"
              aria-label={`Show photo ${index + 1}: ${photo.caption}`}
              aria-current={index === activeIndex ? 'true' : undefined}
            >
              <span className={`h-2 rounded-full transition-all ${index === activeIndex ? 'w-5 bg-editorial-accent' : 'w-2 bg-editorial-line'}`} />
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default RacePhotoGallery;
