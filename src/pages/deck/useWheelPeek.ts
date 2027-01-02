import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { Grown } from './deckWheel';
import { AT_REST, handOver, isAtFront, isSettled, peekToward, peekWheel, type Peek } from './wheelPeek';

interface Options {
  stageRef: RefObject<HTMLElement>;
  reduced: () => boolean;
  /** Draw the cards again: what `view` returns has changed. */
  repaint: () => void;
}

/** Rolls the wheel to the card under the pointer, and back when the pointer leaves it. */
export function useWheelPeek({ stageRef, reduced, repaint }: Options) {
  const peeks = useRef<Peek[]>([]);
  const offsets = useRef<number[]>([]);
  const still = useRef(false);
  const wasFree = useRef(false);
  /** The card under the pointer when the wheel stops. It waits until the pointer leaves it, so it doesn't roll away what was just chosen. */
  const waiting = useRef(-1);
  const frame = useRef(0);
  const last = useRef(0);
  const latest = useRef({ reduced, repaint });
  latest.current = { reduced, repaint };

  /** Start moving if the pointer or the wheel changed anything; stops by itself once every card has settled. */
  const wake = useCallback(() => {
    if (frame.current) return;
    last.current = performance.now();
    const tick = (now: number) => {
      const stage = stageRef.current;
      if (!stage) { frame.current = 0; return; }
      const dt = Math.min(0.05, Math.max(0, now - last.current) / 1000);
      last.current = now;
      const cards = Array.from(stage.querySelectorAll<HTMLElement>('.deck-ring .deck-card'));
      const free = still.current && stage.dataset.expanded !== 'true' && window.matchMedia('(hover:hover)').matches;
      // The top card only rises (deck.css).
      const over = free ? cards.findIndex((card, i) => Math.abs(offsets.current[i]) > 0.5 && card.matches(':hover')) : -1;
      if (free && !wasFree.current) waiting.current = over;
      else if (over !== waiting.current) waiting.current = -1;
      wasFree.current = free;
      const chosen = over === waiting.current ? -1 : over;
      // While the wheel is rolled, the moved cards must not take the pointer from the hovered one.
      stage.dataset.rolled = String(chosen >= 0);
      let moving = false;
      peeks.current = cards.map((_, i) => {
        const before = peeks.current[i] ?? AT_REST;
        const up = i === chosen;
        if (isSettled(before, up)) return before;
        moving = true;
        return latest.current.reduced() ? { ...AT_REST, lift: up ? 1 : 0 } : peekToward(before, up, dt);
      });
      if (moving) latest.current.repaint();
      frame.current = moving ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  }, [stageRef]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.addEventListener('pointerover', wake);
    stage.addEventListener('pointerleave', wake);
    wake();
    return () => {
      stage.removeEventListener('pointerover', wake);
      stage.removeEventListener('pointerleave', wake);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [stageRef, wake]);

  /** What to show for the wheel at `position`, with each card's place there. `landed` is true once it has stopped. */
  const view = useCallback((position: number, grown: Grown[], places: number[], landed: boolean) => {
    if (places.length !== offsets.current.length) { peeks.current = places.map(() => AT_REST); waiting.current = -1; }
    offsets.current = places;
    if (still.current !== landed) { still.current = landed; wake(); }
    return peekWheel(position, grown, places, peeks.current);
  }, [wake]);

  /** The card the wheel has rolled to, if it is at the front, or -1. */
  const atFront = useCallback(() => peeks.current.findIndex(isAtFront), []);
  /** The wheel itself is now where it was only shown to be. */
  const release = useCallback(() => { peeks.current = peeks.current.map(handOver); wake(); }, [wake]);

  return { view, atFront, release };
}
