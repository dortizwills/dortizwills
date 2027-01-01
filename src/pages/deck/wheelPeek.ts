/**
 * Hovering a card rolls the wheel until that card is in the main slot, and leaving it rolls the wheel back. The wheel's own
 * position never changes: this only works out how far to turn what is shown, so a click or a scroll can carry on from there.
 */
import { ease, type Grown } from './deckWheel';

/** Seconds the roll takes to come most of the way; it settles in about a second. */
const ROLL_S = 0.4;
/** Degrees the cards part by halfway, as the hovered card and the top one trade size, so they don't cut through each other. */
const GAP = 3;
/** Seconds that gap takes to close once the wheel takes over. */
const CLOSE_S = 0.12;

const smooth = (value: number) => { const x = Math.min(1, Math.max(0, value)); return x * x * (3 - 2 * x); };
const between = (value: number, from: number, to: number) => smooth((value - from) / (to - from));

/** `lift` is how far the wheel has rolled toward this card, 0 to 1. `gap` is what is left of its gap after the wheel took over. */
export interface Peek { lift: number; speed: number; gap: number }
export const AT_REST: Peek = { lift: 0, speed: 0, gap: 0 };
export const isSettled = ({ lift, speed, gap }: Peek, up: boolean) => lift === (up ? 1 : 0) && speed === 0 && gap === 0;
const gapOf = ({ lift, gap }: Peek) => gap + GAP * between(lift, 0, 0.5) * (1 - between(lift, 0.5, 1));

export function peekToward(before: Peek, up: boolean, dt: number): Peek {
  const goal = up ? 1 : 0;
  const [lift, speed] = ease(before.lift, goal, before.speed, dt, ROLL_S);
  const gap = before.gap * Math.exp(-dt / CLOSE_S);
  const done = Math.abs(lift - goal) < 0.001 && Math.abs(speed) < 0.01;
  return { lift: done ? goal : lift, speed: done ? 0 : speed, gap: gap < 0.01 ? 0 : gap };
}
/** The wheel has taken over from here: only the gap is left to close. */
export const handOver = (peek: Peek): Peek => ({ ...AT_REST, gap: gapOf(peek) });
/** More than halfway, the card has the front of the wheel. */
export const isAtFront = ({ lift }: Peek) => lift > 0.5;

/** The wheel as it is shown. `offsets` are each card's places from the top at rest, negative to the left. */
export function peekWheel(position: number, grown: Grown[], offsets: number[], peeks: Peek[]) {
  let shift = 0;
  let taken = 0;
  const risen = new Map<number, number>();
  peeks.forEach((peek, i) => {
    if (!peek.lift) return;
    shift += offsets[i] * smooth(peek.lift);
    taken += between(peek.lift, 0, 0.7);
    risen.set(Math.round(position + offsets[i]), between(peek.lift, 0.3, 1));
  });
  const left = Math.max(0, 1 - taken);
  // A card the wheel has already made larger than hovering has keeps that size.
  const shown = grown.map(card => ({ ...card, size: risen.has(card.at) ? Math.max(card.size, risen.get(card.at) ?? 0) : card.size * left }));
  risen.forEach((size, at) => { if (!grown.some(card => card.at === at)) shown.push({ at, size, speed: 0 }); });
  return {
    position: position + shift,
    grown: risen.size ? shown : grown,
    /** Degrees to add to a card's place, to open the gap beside each hovered card. */
    part: (offset: number) => peeks.reduce((sum, peek, i) => {
      const side = Math.sign(offsets[i]);
      return sum + gapOf(peek) * side * (offset * side >= offsets[i] * side - 0.01 ? 1 : -1);
    }, 0),
  };
}
