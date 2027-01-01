import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { calmToward, follows, hoverLayer, hoverPose, isNear, isOver, liftToward, LOWERED, nearness, type HoverPose, type HoverStyle, type Lifted, type Pointer } from './cardHover';
import { wheelAngle } from './deckWheel';

export interface HoverPlace { offset: number; layer: number; scale: number }

interface Options {
  stageRef: RefObject<HTMLElement>;
  /** `null` leaves hovering to deck.css. */
  style: HoverStyle | null;
  reduced: () => boolean;
}

/** How dark the edge that tips away gets, per degree. */
const SHADE = 0.018;
/** Seconds a card takes to catch up with the pointer. */
const FOLLOW_S = 0.12;
const VARS = ['--lift-3d', '--lift-move', '--lift-scale', '--lift-dim', '--lift-shade', '--lift-from'];
const MIDDLE: Pointer = { x: 0, y: 0 };
const limit = (value: number) => Math.min(1, Math.max(-1, value));

/** The top card's own rise stays apart, in `scale`: usePageMove reads it, so a page opens from the size the card is shown at. */
function pose(card: HTMLElement, { around, x, y, z, tipX, tipY, turn, hinge, scale, dim, rise }: HoverPose) {
  const moved = [around, x, z, tipX, tipY, turn, scale - 1].some(value => Math.abs(value) > 0.0001);
  if (!moved && Math.abs(y) < 0.0001 && rise === 1) { VARS.forEach(name => card.style.removeProperty(name)); return; }
  const set = (name: string, value: string) => card.style.setProperty(name, value);
  set('--lift-scale', rise.toFixed(4));
  set('--lift-dim', dim.toFixed(3));
  if (moved) {
    card.style.removeProperty('--lift-move');
    set('--lift-3d', `translateY(var(--ring-r)) rotate(${around.toFixed(3)}deg) translateY(calc(var(--ring-r) * -1)) translate(${(x * 100).toFixed(3)}%,${(y * 100).toFixed(3)}%) scale(${scale.toFixed(4)})`
      + ` perspective(calc(var(--card-w) * 1.15)) translateZ(calc(var(--card-w) * ${z.toFixed(4)})) rotateZ(${turn.toFixed(3)}deg) rotateY(${tipY.toFixed(3)}deg) translateY(${hinge * 100}%) rotateX(${tipX.toFixed(3)}deg) translateY(${hinge * -100}%)`);
  } else {
    card.style.removeProperty('--lift-3d');
    set('--lift-move', `0 ${(y * 100).toFixed(3)}%`);
  }
  const sideways = Math.abs(tipY) >= Math.abs(tipX);
  set('--lift-from', sideways ? (tipY < 0 ? 'to right' : 'to left') : (tipX > 0 ? 'to bottom' : 'to top'));
  set('--lift-shade', Math.min(0.6, Math.max(Math.abs(tipX), Math.abs(tipY)) * SHADE).toFixed(3));
}

/** Brings the card under the pointer to the front and moves the others to suit, painting each frame straight to the DOM. */
export function useCardHover({ stageRef, style, reduced }: Options) {
  const lifted = useRef<Lifted[]>([]);
  const calm = useRef(1);
  const places = useRef<HoverPlace[]>([]);
  const still = useRef(false);
  const arriving = useRef(-1);
  /** The card left under the pointer when a clicked one lands. It waits for the pointer to leave it, so it doesn't cover what was just chosen. */
  const waiting = useRef(-1);
  const mouse = useRef<{ x: number; y: number } | null>(null);
  const pointer = useRef(MIDDLE);
  const frame = useRef(0);
  const last = useRef(0);
  const latest = useRef({ style, reduced });
  latest.current = { style, reduced };

  const paint = useCallback(() => {
    const cards = stageRef.current?.querySelectorAll<HTMLElement>('.deck-ring .deck-card');
    if (!cards) return;
    const { style: now } = latest.current;
    const wheel = {
      offsets: places.current.map(place => place.offset), sizes: places.current.map(place => place.scale),
      lifts: places.current.map((_, i) => lifted.current[i]?.lift ?? 0), calm: calm.current, pointer: pointer.current, arriving: arriving.current,
    };
    cards.forEach((card, i) => {
      if (!places.current[i]) return;
      const { layer } = places.current[i];
      if (!now) { card.style.zIndex = String(layer); delete card.dataset.over; VARS.forEach(name => card.style.removeProperty(name)); return; }
      const arrives = i === arriving.current;
      card.style.zIndex = String(hoverLayer(layer, wheel.lifts[i], arrives));
      card.dataset.over = String(isOver(wheel.lifts[i], arrives));
      pose(card, hoverPose(now, i, wheel));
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
      const touched = free ? cards.findIndex(card => card.matches(':hover')) : -1;
      if (free && arriving.current >= 0) waiting.current = touched === arriving.current ? -1 : touched;
      else if (free && touched !== waiting.current) waiting.current = -1;
      const under = touched === waiting.current ? -1 : touched;
      // A clicked card stays at the front while the wheel carries it into the main slot.
      arriving.current = still.current || stage.dataset.expanded === 'true' ? -1 : cards.findIndex((card, i) => card.classList.contains('is-front') && Math.abs(places.current[i]?.offset ?? 9) < 5 && (i === arriving.current || (lifted.current[i]?.lift ?? 0) > 0.02 && Math.abs(places.current[i].offset) > 0.1));
      // The others' moved edges must not take the pointer from the hovered card.
      stage.dataset.pressing = String(under >= 0 && !cards[under].classList.contains('is-front'));
      const spot = under >= 0 ? cards[under].querySelector('.deck-card-spot')?.getBoundingClientRect() : undefined;
      const aim = spot && mouse.current ? { x: limit((mouse.current.x - spot.left - spot.width / 2) / spot.width * 2), y: limit((mouse.current.y - spot.top - spot.height / 2) / spot.height * 2) } : MIDDLE;

      /** The pointer's own place round the wheel, for cards that answer to how near it is. */
      const ring = stage.querySelector<HTMLElement>('.deck-ring');
      let along: number | null = null;
      if (isNear(style) && under >= 0 && ring && mouse.current) {
        const box = ring.getBoundingClientRect();
        const zoom = box.width / ring.offsetWidth || 1;
        const card = cards[under];
        const radius = parseFloat(getComputedStyle(card).transformOrigin.split(' ')[1]) - card.offsetHeight / 2;
        const middle = { x: box.left + (card.offsetLeft + card.offsetWidth / 2) * zoom, y: box.top + (card.offsetTop + card.offsetHeight / 2 + radius) * zoom };
        along = Math.atan2(mouse.current.x - middle.x, middle.y - mouse.current.y) * 180 / Math.PI;
      }

      let moving = false;
      const calmer = latest.current.reduced();
      lifted.current = cards.map((_, i) => {
        const before = lifted.current[i] ?? LOWERED;
        const goal = i === arriving.current ? Math.max(before.lift, 0.999) : along === null ? (i === under ? 1 : 0) : nearness(wheelAngle(places.current[i]?.offset ?? 9) - along);
        if (before.lift === goal && before.speed === 0) return before;
        moving = true;
        return calmer ? { lift: goal, speed: 0 } : liftToward(style, before, goal, dt);
      });
      if (follows(style)) {
        const pull = 1 - Math.exp(-dt / FOLLOW_S);
        const from = pointer.current;
        pointer.current = { x: from.x + (aim.x - from.x) * pull, y: from.y + (aim.y - from.y) * pull };
        if (calmer || Math.hypot(aim.x - pointer.current.x, aim.y - pointer.current.y) < 0.003) pointer.current = aim;
        else moving = true;
      }
      const before = calm.current;
      calm.current = calmToward(before, still.current, dt);
      paint();
      frame.current = moving || calm.current !== before || arriving.current >= 0 ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  }, [paint, stageRef]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !style) return;
    const move = (event: PointerEvent) => { mouse.current = { x: event.clientX, y: event.clientY }; wake(); };
    const events = isNear(style) || follows(style) ? ['pointermove', 'pointerover', 'pointerleave'] as const : ['pointerover', 'pointerleave'] as const;
    events.forEach(name => stage.addEventListener(name, move));
    return () => {
      events.forEach(name => stage.removeEventListener(name, move));
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      lifted.current = [];
      arriving.current = -1;
      waiting.current = -1;
      pointer.current = MIDDLE;
      delete stage.dataset.pressing;
      paint();
    };
  }, [style, stageRef, wake, paint]);

  /** Call on every frame of the wheel, with where it put each card. `landed` is true once it has stopped. */
  return useCallback((now: HoverPlace[], landed: boolean) => {
    if (now.length !== places.current.length) { lifted.current = []; arriving.current = -1; }
    places.current = now;
    const changed = still.current !== landed;
    still.current = landed;
    paint();
    if (changed) wake();
  }, [paint, wake]);
}
