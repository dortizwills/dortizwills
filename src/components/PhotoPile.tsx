import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RotateCcw, ArrowRight } from 'lucide-react';
import type { PilePhoto } from '@/data/aboutPhotos';

/** Where one card sits on the table, relative to the table's center. */
interface CardState {
  x: number;
  y: number;
  rot: number;
  z: number;
  /** Held above the table, invisible, ready to drop onto the pile. */
  lifted: boolean;
  /** Animate the next move (off while dragging or coasting). */
  animate: boolean;
  /** Stagger for the drop, in ms. */
  delay: number;
}

const FRAME = 10; // white border around the photo, px
const CAPTION = 38; // caption strip under the photo, px
const LIFT_MS = 260;
const DROP_STAGGER = 75;

const rand = (min: number, max: number) => min + Math.random() * (max - min);

const shuffle = <T,>(items: T[]) => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** A loose stack near the center; order[0] ends up on top. */
const pileFor = (order: number[], lifted: boolean): CardState[] => {
  const cards: CardState[] = [];
  order.forEach((photoIndex, rank) => {
    cards[photoIndex] = {
      x: rand(-22, 22),
      y: rand(-16, 16),
      rot: rand(-9, 9),
      z: order.length - rank,
      lifted,
      animate: true,
      delay: (order.length - 1 - rank) * DROP_STAGGER,
    };
  });
  return cards;
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

interface PhotoPileProps {
  photos: PilePhoto[];
}

/** Photos dropped on a table: drag them aside to see the ones underneath, or reset to shuffle them back into a pile. */
const PhotoPile = ({ photos }: PhotoPileProps) => {
  const tableRef = useRef<HTMLDivElement>(null);
  const [tableWidth, setTableWidth] = useState(720);
  // The first photo starts on top; everything under it is shuffled. Reset shuffles the whole pile.
  const [cards, setCards] = useState<CardState[]>(() =>
    pileFor([0, ...shuffle(photos.map((_, i) => i).slice(1))], !prefersReducedMotion()));
  const cardsRef = useRef(cards);
  cardsRef.current = cards;
  const drag = useRef<{ index: number; id: number; startX: number; startY: number; originX: number; originY: number; samples: { x: number; y: number; t: number }[] } | null>(null);
  const coastFrame = useRef<number>();
  const timers = useRef<number[]>([]);
  const nextSide = useRef(1);
  const reduced = useRef(prefersReducedMotion());

  // Size cards from the table's width so the pile fits a phone as well as a desktop column.
  useLayoutEffect(() => {
    const el = tableRef.current;
    if (!el) return;
    const measure = () => setTableWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const base = Math.max(150, Math.min(250, tableWidth * 0.46));
  const sizeOf = (photo: PilePhoto) => {
    const w = base * Math.sqrt(photo.aspect);
    const h = base / Math.sqrt(photo.aspect);
    return { photoW: w, photoH: h, cardW: w + FRAME * 2, cardH: h + FRAME + CAPTION };
  };
  const tallest = Math.max(...photos.map(p => sizeOf(p).cardH));
  const tableHeight = Math.round(tallest + 90);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  // Drop the pile onto the table the first time it scrolls into view.
  useEffect(() => {
    if (!cardsRef.current.some(c => c.lifted)) return;
    const el = tableRef.current;
    const drop = () => requestAnimationFrame(() => setCards(cs => cs.map(c => ({ ...c, lifted: false }))));
    if (!el || typeof IntersectionObserver === 'undefined') { drop(); return; }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { drop(); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    if (coastFrame.current) cancelAnimationFrame(coastFrame.current);
  }, []);

  const isAside = (card: CardState, photo: PilePhoto) => {
    const { cardW, cardH } = sizeOf(photo);
    return Math.hypot(card.x, card.y) > Math.min(cardW, cardH) * 0.55;
  };

  /** The highest card still on the pile, or -1 once every card has been moved aside. */
  const topIndex = (() => {
    let best = -1;
    cards.forEach((c, i) => {
      if (!isAside(c, photos[i]) && (best < 0 || c.z > cards[best].z)) best = i;
    });
    return best;
  })();
  const onPile = cards.filter((c, i) => !isAside(c, photos[i])).length;

  const clamp = (index: number, x: number, y: number) => {
    const { cardW, cardH } = sizeOf(photos[index]);
    // Cards may hang off the table's edge, which narrow screens need to clear the pile.
    const maxX = tableWidth / 2 + cardW * 0.2;
    const maxY = Math.max(0, tableHeight / 2 - cardH * 0.3);
    return { x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) };
  };

  const update = (index: number, patch: Partial<CardState>) =>
    setCards(cs => cs.map((c, i) => (i === index ? { ...c, ...patch } : c)));

  const onPointerDown = (index: number) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (coastFrame.current) cancelAnimationFrame(coastFrame.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    const card = cardsRef.current[index];
    const topZ = Math.max(...cardsRef.current.map(c => c.z));
    drag.current = { index, id: e.pointerId, startX: e.clientX, startY: e.clientY, originX: card.x, originY: card.y, samples: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
    update(index, { z: card.z === topZ ? card.z : topZ + 1, animate: false, delay: 0 });
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    d.samples.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (d.samples.length > 5) d.samples.shift();
    const pos = clamp(d.index, d.originX + e.clientX - d.startX, d.originY + e.clientY - d.startY);
    update(d.index, pos);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const first = d.samples[0];
    const last = d.samples[d.samples.length - 1];
    const dt = Math.max(1, last.t - first.t);
    let vx = (last.x - first.x) / dt;
    let vy = (last.y - first.y) / dt;
    if (reduced.current || Math.hypot(vx, vy) < 0.15) return;
    // A flick keeps the card sliding across the table for a moment, like paper on wood.
    const index = d.index;
    let prev = performance.now();
    const step = (now: number) => {
      const elapsed = Math.min(32, now - prev);
      prev = now;
      const card = cardsRef.current[index];
      const pos = clamp(index, card.x + vx * elapsed, card.y + vy * elapsed);
      if (pos.x !== card.x + vx * elapsed) vx = 0;
      if (pos.y !== card.y + vy * elapsed) vy = 0;
      const friction = Math.pow(0.9, elapsed / 16);
      vx *= friction;
      vy *= friction;
      update(index, { ...pos, rot: card.rot + vx * 1.2 });
      if (Math.hypot(vx, vy) > 0.02) coastFrame.current = requestAnimationFrame(step);
    };
    coastFrame.current = requestAnimationFrame(step);
  };

  /** Slide the top card off to one side, for people who would rather press a button than drag. */
  const nextPhoto = useCallback(() => {
    if (topIndex < 0) return;
    const side = nextSide.current;
    nextSide.current = -side;
    const { cardW } = sizeOf(photos[topIndex]);
    const x = side * Math.max(cardW * 0.85, tableWidth / 2 - cardW * 0.42);
    const pos = clamp(topIndex, x, rand(-tableHeight * 0.18, tableHeight * 0.18));
    update(topIndex, { ...pos, rot: side * rand(6, 16), animate: true, delay: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topIndex, tableWidth, tableHeight]);

  /** Scoop everything up, shuffle, and drop the photos back onto the table one after another. */
  const resetPile = () => {
    if (coastFrame.current) cancelAnimationFrame(coastFrame.current);
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const order = shuffle(photos.map((_, i) => i));
    if (reduced.current) {
      setCards(pileFor(order, false).map(c => ({ ...c, animate: false })));
      return;
    }
    setCards(cs => cs.map(c => ({ ...c, lifted: true, animate: true, delay: 0 })));
    later(() => {
      setCards(pileFor(order, true).map(c => ({ ...c, animate: false })));
      requestAnimationFrame(() => requestAnimationFrame(() =>
        setCards(cs => cs.map(c => ({ ...c, lifted: false, animate: true })))));
    }, LIFT_MS + 20);
  };

  const current = topIndex >= 0 ? photos[topIndex] : null;

  return (
    <div>
      <div
        ref={tableRef}
        className="photo-pile-table relative overflow-hidden rounded-2xl border border-editorial-line bg-editorial-soft select-none"
        style={{ height: tableHeight }}
      >
        {photos.map((photo, i) => {
          const card = cards[i];
          const { photoW, photoH, cardW, cardH } = sizeOf(photo);
          const lift = card.lifted ? ' translateY(-70px) scale(1.14)' : '';
          return (
            <div
              key={photo.id}
              role="group"
              aria-roledescription="photo card"
              aria-label={photo.caption}
              aria-hidden={i !== topIndex}
              onPointerDown={onPointerDown(i)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="photo-pile-card absolute left-1/2 top-1/2 cursor-grab active:cursor-grabbing bg-white rounded-[3px]"
              style={{
                width: cardW,
                height: cardH,
                marginLeft: -cardW / 2,
                marginTop: -cardH / 2,
                zIndex: card.z,
                padding: `${FRAME}px ${FRAME}px 0`,
                touchAction: 'none',
                opacity: card.lifted ? 0 : 1,
                transform: `translate(${card.x}px, ${card.y}px) rotate(${card.rot}deg)${lift}`,
                transition: card.animate && !reduced.current
                  ? `transform ${card.lifted ? LIFT_MS : 420}ms cubic-bezier(.2,.9,.3,1.15) ${card.delay}ms, opacity ${card.lifted ? LIFT_MS : 160}ms ease ${card.delay}ms`
                  : 'none',
              }}
            >
              <div className="overflow-hidden bg-neutral-200" style={{ width: photoW, height: photoH }}>
                {photo.video ? (
                  <video
                    src={photo.video}
                    poster={photo.src}
                    aria-label={photo.alt}
                    className="h-full w-full object-cover pointer-events-none"
                    autoPlay={!reduced.current}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    draggable={false}
                    loading="lazy"
                    className="h-full w-full object-cover pointer-events-none"
                  />
                )}
              </div>
              <p className="font-hand text-[22px] leading-none text-neutral-800 text-center truncate px-1" style={{ height: CAPTION, lineHeight: `${CAPTION}px` }}>
                {photo.caption}
              </p>
            </div>
          );
        })}
        {topIndex < 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="font-hand text-2xl text-editorial-muted text-center px-6">That's the whole pile!</p>
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-col gap-4">
        <div aria-live="polite" className="min-h-[4.5rem]">
          {current ? (
            <>
              <p className="font-heading text-lg font-medium text-editorial-fg">{current.caption}</p>
              <p className="text-editorial-muted leading-relaxed">{current.description}</p>
            </>
          ) : (
            <p className="text-editorial-muted leading-relaxed">You've seen them all. Reset the pile to shuffle them back together.</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={nextPhoto}
            disabled={topIndex < 0}
            className="h-10 rounded-full border border-editorial-line px-4 text-sm text-editorial-fg flex items-center gap-2 hover:bg-editorial-soft transition-colors disabled:opacity-40 disabled:pointer-events-none"
          >
            Next photo <ArrowRight size={16} />
          </button>
          <button
            type="button"
            onClick={resetPile}
            className="h-10 rounded-full bg-editorial-fg px-4 text-sm text-editorial-bg flex items-center gap-2 hover:bg-editorial-fg/90 transition-colors"
          >
            <RotateCcw size={16} /> Reset pile
          </button>
          <span className="text-sm text-editorial-muted whitespace-nowrap">{onPile} of {photos.length} on the pile</span>
        </div>
      </div>
    </div>
  );
};

export default PhotoPile;
