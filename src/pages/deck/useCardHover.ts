import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { calmToward, hoverLayer, hoverPose, liftToward, LOWERED, type HoverStyle, type Lifted } from './cardHover';

export interface HoverPlace { offset: number; layer: number }

interface Options {
  stageRef: RefObject<HTMLElement>;
  /** `null` leaves hovering to deck.css. */
  style: HoverStyle | null;
  reduced: () => boolean;
}

/** Lifts the card under the pointer and moves the ones above it aside, painting each frame straight to the DOM. */
export function useCardHover({ stageRef, style, reduced }: Options) {
  const lifted = useRef<Lifted[]>([]);
  const calm = useRef(1);
  const places = useRef<HoverPlace[]>([]);
  const still = useRef(false);
  const frame = useRef(0);
  const last = useRef(0);
  const latest = useRef({ style, reduced });
  latest.current = { style, reduced };

  const paint = useCallback(() => {
    const cards = stageRef.current?.querySelectorAll<HTMLElement>('.deck-ring .deck-card');
    if (!cards) return;
    const offsets = places.current.map(place => place.offset);
    const lifts = offsets.map((_, i) => lifted.current[i]?.lift ?? 0);
    const { style: now } = latest.current;
    cards.forEach((card, i) => {
      if (!places.current[i]) return;
      const lift = now ? lifts[i] : 0;
      card.style.zIndex = String(hoverLayer(places.current[i].layer, lift, !still.current && card.classList.contains('is-front')));
      card.dataset.lifted = String(lift > 0);
      if (!now) return;
      const { x, y, turn, scale, dim } = hoverPose(now, i, offsets, lifts, calm.current);
      card.style.setProperty('--lift-move', `${(x * 100).toFixed(3)}% ${(y * 100).toFixed(3)}%`);
      card.style.setProperty('--lift-turn', `${turn.toFixed(3)}deg`);
      card.style.setProperty('--lift-scale', scale.toFixed(4));
      card.style.setProperty('--lift-dim', dim.toFixed(3));
    });
  }, [stageRef]);

  /** Start moving if the pointer or the wheel changed anything; stops by itself once every card has settled. */
  const wake = useCallback(() => {
    if (frame.current || !latest.current.style) return;
    last.current = performance.now();
    const tick = (now: number) => {
      const stage = stageRef.current;
      const dt = Math.min(0.05, Math.max(0, now - last.current) / 1000);
      last.current = now;
      const cards = Array.from(stage?.querySelectorAll<HTMLElement>('.deck-ring .deck-card') ?? []);
      const free = still.current && stage?.dataset.expanded !== 'true' && window.matchMedia('(hover:hover)').matches;
      let moving = false;
      lifted.current = cards.map((card, i) => {
        const before = lifted.current[i] ?? LOWERED;
        const up = free && card.matches(':hover');
        const next = latest.current.reduced() ? { lift: up ? 1 : 0, speed: 0 } : liftToward(before, up, dt);
        if (next.lift !== (up ? 1 : 0) || next.lift !== before.lift) moving = true;
        return next;
      });
      const before = calm.current;
      calm.current = calmToward(before, still.current, dt);
      paint();
      frame.current = moving || calm.current !== before ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  }, [paint, stageRef]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !style) return;
    stage.addEventListener('pointerover', wake);
    stage.addEventListener('pointerleave', wake);
    return () => {
      stage.removeEventListener('pointerover', wake);
      stage.removeEventListener('pointerleave', wake);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      lifted.current = [];
      paint();
    };
  }, [style, stageRef, wake, paint]);

  /** Call on every frame of the wheel, with where it put each card. `landed` is true once it has stopped. */
  return useCallback((now: HoverPlace[], landed: boolean) => {
    if (now.length !== places.current.length) lifted.current = [];
    places.current = now;
    const changed = still.current !== landed;
    still.current = landed;
    paint();
    if (changed) wake();
  }, [paint, wake]);
}
