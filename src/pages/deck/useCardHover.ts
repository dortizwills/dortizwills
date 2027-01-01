import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { calmToward, HOVER, hoverLayer, hoverPose, isRaised, liftToward, LOWERED, raised, type HoverPose, type HoverStyle, type Lifted } from './cardHover';

export interface HoverPlace { offset: number; layer: number }

interface Options {
  stageRef: RefObject<HTMLElement>;
  /** `null` leaves hovering to deck.css. */
  style: HoverStyle | null;
  reduced: () => boolean;
}

/** How dark the edge that tips away gets, per degree. */
const SHADE = 0.018;
const VARS = ['--lift-3d', '--lift-move', '--lift-scale', '--lift-dim', '--lift-shade', '--lift-from'];

/** `scale` stays apart from the 3D: usePageMove reads it, so a page opens from the size the top card is shown at. */
function pose(card: HTMLElement, { x, y, z, tipX, tipY, turn, wide, tall, scale, dim }: HoverPose) {
  const flat = [x, z, tipX, tipY, turn, wide - 1, tall - 1].every(value => Math.abs(value) < 0.0001);
  if (flat && Math.abs(y) < 0.0001 && Math.abs(scale - 1) < 0.0001) { VARS.forEach(name => card.style.removeProperty(name)); return; }
  card.style.setProperty('--lift-move', `${(x * 100).toFixed(3)}% ${(y * 100).toFixed(3)}%`);
  card.style.setProperty('--lift-scale', scale.toFixed(4));
  card.style.setProperty('--lift-dim', dim.toFixed(3));
  if (flat) card.style.removeProperty('--lift-3d');
  else card.style.setProperty('--lift-3d', `perspective(calc(var(--card-w) * 1.15)) translateZ(calc(var(--card-w) * ${z.toFixed(4)})) rotateZ(${turn.toFixed(3)}deg) rotateY(${tipY.toFixed(3)}deg) rotateX(${tipX.toFixed(3)}deg) scale(${wide.toFixed(4)},${tall.toFixed(4)})`);
  const sideways = Math.abs(tipY) >= Math.abs(tipX);
  card.style.setProperty('--lift-from', sideways ? (tipY < 0 ? 'to right' : 'to left') : (tipX > 0 ? 'to bottom' : 'to top'));
  card.style.setProperty('--lift-shade', Math.min(0.6, Math.max(Math.abs(tipX), Math.abs(tipY)) * SHADE).toFixed(3));
}

/** Lifts the card under the pointer and lets it act on the ones above, painting each frame straight to the DOM. */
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
    const all = offsets.map((_, i) => lifted.current[i] ?? LOWERED);
    const { style: now } = latest.current;
    cards.forEach((card, i) => {
      if (!places.current[i]) return;
      const { layer } = places.current[i];
      if (!now) { card.style.zIndex = String(layer); VARS.forEach(name => card.style.removeProperty(name)); return; }
      card.style.zIndex = String(hoverLayer(now, layer, all[i].lift, !still.current && card.classList.contains('is-front')));
      card.dataset.over = String(HOVER[now].over && all[i].lift > 0.5);
      pose(card, hoverPose(now, i, offsets, all, calm.current));
    });
  }, [stageRef]);

  /** Start moving if the pointer or the wheel changed anything; stops by itself once every card has settled. */
  const wake = useCallback(() => {
    if (frame.current || !latest.current.style) return;
    last.current = performance.now();
    const tick = (now: number) => {
      const stage = stageRef.current;
      const style = latest.current.style;
      if (!stage || !style) { frame.current = 0; return; }
      const dt = Math.min(0.05, Math.max(0, now - last.current) / 1000);
      last.current = now;
      const cards = Array.from(stage.querySelectorAll<HTMLElement>('.deck-ring .deck-card'));
      const free = still.current && stage.dataset.expanded !== 'true' && window.matchMedia('(hover:hover)').matches;
      const under = free ? cards.findIndex(card => card.matches(':hover')) : -1;
      // While a card is pressing on the others, their moved edges must not take the pointer from it.
      stage.dataset.pressing = String(under >= 0 && !cards[under].classList.contains('is-front'));
      let moving = false;
      lifted.current = cards.map((_, i) => {
        const before = lifted.current[i] ?? LOWERED;
        const up = i === under;
        if (isRaised(before, up)) return before;
        moving = true;
        return latest.current.reduced() ? raised(up) : liftToward(style, before, up, dt);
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
      delete stage.dataset.pressing;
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
