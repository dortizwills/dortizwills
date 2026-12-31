import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { advance, cardAt, isResting, nearestTurn, restAt, settleDrag, settleScroll, type DeckMotion } from './deckWheel';

/** Scroll distance for one card. A mouse wheel notch (about 100px) settles on the next card. */
const SCROLL_PX = 180;
/** Scrolling settles on a card after this long without another scroll event. */
const SCROLL_REST_MS = 130;

interface Options {
  /** Changes whenever the set of cards does (a filter): the deck then fades in at its new card instead of turning to it. */
  deckKey: string;
  count: number;
  /** The selected card. Changing it from outside turns the wheel to it. */
  index: number;
  /** Turning the wheel selects the card it is passing. */
  onIndex: (index: number) => void;
  /** Go straight to each card: reduced motion, or the cards are covered by an open window. */
  instant: () => boolean;
  paint: (motion: DeckMotion) => void;
}

export interface DeckWheelControl {
  step: (cards: number) => void;
  scroll: (px: number) => void;
  /** Follow a finger or pointer: pass how many cards it has moved since the drag began. */
  dragStart: () => void;
  dragTo: (cards: number) => void;
  dragEnd: () => void;
}

/** Drives the wheel and the cards from one endless position, painting each frame straight to the DOM. */
export function useDeckWheel({ deckKey, count, index, onIndex, instant, paint }: Options): DeckWheelControl {
  const motion = useRef(restAt(index));
  const target = useRef(index);
  const frame = useRef(0);
  const drag = useRef<{ from: number; at: number; time: number; speed: number } | null>(null);
  const scrollTimer = useRef(0);
  const latest = useRef({ count, onIndex, instant, paint });
  latest.current = { count, onIndex, instant, paint };

  const run = useCallback(() => {
    if (latest.current.instant()) {
      cancelAnimationFrame(frame.current); frame.current = 0;
      motion.current = restAt(Math.round(target.current));
      latest.current.paint(motion.current);
      return;
    }
    if (frame.current) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
      last = now;
      motion.current = advance(motion.current, target.current, dt);
      const done = isResting(motion.current, target.current);
      if (done) motion.current = restAt(target.current);
      latest.current.paint(motion.current);
      frame.current = done ? 0 : requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, []);

  /** Turn to a position and select the card there. */
  const turnTo = useCallback((position: number) => {
    const before = cardAt(target.current, latest.current.count);
    target.current = position;
    const now = cardAt(position, latest.current.count);
    if (now !== before) latest.current.onIndex(now);
    run();
  }, [run]);

  const shownKey = useRef(deckKey);
  useLayoutEffect(() => {
    if (shownKey.current !== deckKey) {
      shownKey.current = deckKey;
      window.clearTimeout(scrollTimer.current);
      drag.current = null;
      target.current = index;
      motion.current = { ...restAt(index), shown: 0 };
      latest.current.paint(motion.current);
    } else if (cardAt(target.current, count) !== index) {
      window.clearTimeout(scrollTimer.current);
      drag.current = null;
      target.current = nearestTurn(Math.round(target.current), index, count);
    }
    run();
  }, [deckKey, index, count, run]);
  useEffect(() => () => { cancelAnimationFrame(frame.current); frame.current = 0; window.clearTimeout(scrollTimer.current); }, []);

  return useMemo(() => ({
    step: cards => { window.clearTimeout(scrollTimer.current); turnTo(Math.round(target.current) + cards); },
    scroll: px => {
      const direction = Math.sign(px);
      window.clearTimeout(scrollTimer.current);
      // One event never turns more than one card, however coarse the mouse.
      turnTo(target.current + Math.min(1, Math.abs(px) / SCROLL_PX) * direction);
      scrollTimer.current = window.setTimeout(() => turnTo(settleScroll(target.current, direction)), SCROLL_REST_MS);
    },
    dragStart: () => {
      window.clearTimeout(scrollTimer.current);
      drag.current = { from: target.current, at: target.current, time: performance.now(), speed: 0 };
    },
    dragTo: cards => {
      const held = drag.current;
      if (!held) return;
      const position = held.from + cards;
      const now = performance.now();
      const elapsed = Math.max(1, now - held.time) / 1000;
      const blend = Math.min(1, elapsed / 0.05);
      held.speed += ((position - held.at) / elapsed - held.speed) * blend;
      held.at = position; held.time = now;
      turnTo(position);
    },
    dragEnd: () => {
      const held = drag.current;
      if (!held) return;
      drag.current = null;
      // Holding still before letting go cancels the flick.
      turnTo(settleDrag(held.at, performance.now() - held.time > 90 ? 0 : held.speed));
    },
  }), [turnTo]);
}
