/**
 * The maths behind the homepage scroll wheel. The wheel and the cards share one endless position: 0 is the first card,
 * 1 the second, and it keeps counting as the wheel goes round, so 17 on a 17-card deck is the first card again.
 */

/** How the cards sit round the wheel. deck.css reads `radius` and `size` as --ring-k and --card-size. */
export interface WheelSpacing {
  /** Degrees between one card and the next. */
  degrees: number;
  /** The wheel's radius, in card widths. */
  radius: number;
  /** Card size, where 1 is as large as the page allows. */
  size: number;
  /** Cards further round than this are off the screen. */
  inView: number;
  /** Size of the other cards next to the top one, which is 1. */
  others: number;
  /** Extra degrees between the top card and the cards on either side of it, so a larger top card doesn't hide them. */
  room: number;
}
export type SpacingName = 'closer' | 'smaller' | 'tucked' | 'clear';
export const spacings: Record<SpacingName, WheelSpacing> = {
  /** 30% less space between cards than the first wheel, which had 30 degrees. */
  closer: { degrees: 21, radius: 1.6, size: 1, inView: 4.6, others: 0.8, room: 0 },
  /** Also 30% closer for their size, with smaller cards on a flatter wheel, so whole cards fit on both sides of the top one. */
  smaller: { degrees: 13.5, radius: 2.6, size: 0.7, inView: 6.5, others: 0.8, room: 0 },
  /** A large top card, with the rest a little over half its size and tucked in behind it. */
  tucked: { degrees: 15, radius: 1.6, size: 1, inView: 5.6, others: 0.58, room: 8 },
  /** The top card stands on its own, over two and a half times the size of the rest, which run as a row of small whole cards on either side. */
  clear: { degrees: 8.6, radius: 2.3, size: 1, inView: 9.4, others: 0.38, room: 9.4 },
};
/** Four tick marks between one project and the next on the bar, so five steps from project to project. */
export const TICKS = 5;
/** Tick marks drawn either side of the centre of the bar: enough to fill it. */
export const TICK_REACH = 7;
/** Seconds the wheel and cards take to ease most of the way to a new spot. */
export const EASE_S = 0.36;
/** The same while a finger or pointer is holding them, so they keep up with the hand. */
export const HELD_EASE_S = 0.2;
/** A card this close to the top is in the main slot, and starts to grow. */
const IN_SLOT = 0.12;
/** Seconds a card takes to grow most of the way in the slot, or to shrink once it leaves. */
const GROW_S = 0.28;
/** A jump longer than this many cards fades across instead of leafing through every card in between. */
const LEAP = 2.5;
const FADE_OUT_S = 0.24;
const FADE_IN_S = 0.5;

export const mod = (value: number, count: number) => ((value % count) + count) % count;
/** Which card a position rests on. */
export const cardAt = (position: number, count: number) => mod(Math.round(position), count);
/** The nearest position showing card `index`, going whichever way round is shorter. */
export function nearestTurn(position: number, index: number, count: number): number {
  const ahead = mod(index - position, count);
  return position + (ahead > count / 2 ? ahead - count : ahead);
}

/** How many times to repeat `count` cards so a short filter still fills the wheel and never shows a gap or an end. */
export const wheelCopies = (count: number, { inView }: WheelSpacing) => (count ? Math.ceil((2 * inView + 1) / count) : 0);

export interface CardPose {
  /** Degrees round the wheel: 0 is the top, positive is to the right. */
  angle: number;
  scale: number;
  /** 0 is as small as the rest, 1 is full size in the main slot. */
  size: number;
  /** Stacking order: the nearer the top of the wheel, the further forward. */
  layer: number;
  visible: boolean;
}
const smooth = (value: number) => { const x = Math.min(1, Math.max(0, value)); return x * x * (3 - 2 * x); };
/** Where place `slot` of a wheel with `total` places sits, for a wheel position. Cards stay small on the wheel; `grown` lists those in or leaving the main slot. */
export function cardPose(slot: number, position: number, total: number, grown: Grown[], { degrees, inView, others, room }: WheelSpacing): CardPose {
  const offset = mod(slot - position + total / 2, total) - total / 2;
  const away = Math.abs(offset);
  const size = grown.find(card => Math.abs(card.at - position - offset) < 0.01)?.size ?? 0;
  return { angle: offset * degrees + Math.sign(offset) * room * smooth(away), scale: others + (1 - others) * size, size, layer: 30 - Math.round(away * 2), visible: away < inView };
}

/** Critically damped spring: eases in and out, never overshoots, and takes a new target mid-move without a jolt. */
export function ease(value: number, target: number, velocity: number, dt: number, time = EASE_S): [value: number, velocity: number] {
  const omega = 2 / time;
  const decay = Math.exp(-omega * dt);
  const offset = value - target;
  const carry = (velocity + omega * offset) * dt;
  return [target + (offset + carry) * decay, (velocity - omega * carry) * decay];
}

/** A card larger than the rest: `at` is its whole-number place on the endless wheel, `size` 0 is small and 1 is full size. */
export interface Grown { at: number; size: number; speed: number }

export interface DeckMotion {
  /** Where the wheel is, and its speed in cards per second. */
  wheel: number; wheelSpeed: number;
  /** Where the cards are. They only part from the wheel to skip over a long jump. */
  cards: number; cardSpeed: number;
  /** 1 is fully shown; dips to 0 to hide the skip. */
  shown: number;
  grown: Grown[];
}
/** The card in the main slot, if the wheel has brought one there and is not on its way past. */
const inSlot = (cards: number, target: number) => {
  const at = Math.round(target);
  return Math.abs(cards - at) < IN_SLOT && Math.abs(target - at) < IN_SLOT ? at : null;
};
const fullAt = (at: number | null): Grown[] => (at === null ? [] : [{ at, size: 1, speed: 0 }]);
export const restAt = (position: number): DeckMotion => ({ wheel: position, wheelSpeed: 0, cards: position, cardSpeed: 0, shown: 1, grown: fullAt(inSlot(position, position)) });
function grow(grown: Grown[], slot: number | null, dt: number): Grown[] {
  const all = slot === null || grown.some(card => card.at === slot) ? grown : [...grown, { at: slot, size: 0, speed: 0 }];
  return all.map(({ at, size, speed }) => {
    const [next, nextSpeed] = ease(size, at === slot ? 1 : 0, speed, dt, GROW_S);
    return { at, size: next, speed: nextSpeed };
  }).filter(card => card.at === slot || card.size > 0.001);
}
const isGrown = (motion: DeckMotion, target: number, within: number) => {
  const slot = inSlot(motion.cards, target);
  return motion.grown.every(card => Math.abs(card.size - (card.at === slot ? 1 : 0)) < within) && (slot === null || motion.grown.some(card => card.at === slot));
};
export const isResting = (motion: DeckMotion, target: number) =>
  motion.shown === 1 && isGrown(motion, target, 0.002) && [motion.wheel - target, motion.cards - target].every(gap => Math.abs(gap) < 0.002)
  && Math.abs(motion.wheelSpeed) < 0.02 && Math.abs(motion.cardSpeed) < 0.02;

/** True once a card has visibly come to a stop at the top, at full size. */
export const hasLanded = (motion: DeckMotion, target: number) =>
  motion.shown === 1 && isGrown(motion, target, 0.03) && Math.abs(motion.cards - target) < 0.03 && Math.abs(target - Math.round(target)) < 0.03;

/** Move the wheel and cards `dt` seconds toward `target`. */
export function advance(motion: DeckMotion, target: number, dt: number, time = EASE_S): DeckMotion {
  const [wheel, wheelSpeed] = ease(motion.wheel, target, motion.wheelSpeed, dt, time);
  const grown = grow(motion.grown, inSlot(motion.cards, target), dt);
  const gap = target - motion.cards;
  if (Math.abs(gap) > LEAP) {
    const shown = Math.max(0, motion.shown - dt / FADE_OUT_S);
    if (shown > 0) return { ...motion, wheel, wheelSpeed, shown, grown };
    // Out of sight: pick up one card short of the target and ease in from there.
    return { wheel, wheelSpeed, cards: target - Math.sign(gap), cardSpeed: 0, shown, grown: [] };
  }
  const [cards, cardSpeed] = ease(motion.cards, target, motion.cardSpeed, dt, time);
  return { wheel, wheelSpeed, cards, cardSpeed, shown: Math.min(1, motion.shown + dt / FADE_IN_S), grown };
}

/** Where a free scroll settles: past a quarter of a card it goes on to the next one, so it never drops back against the scroll. Less than that is a nudge. */
export const settleScroll = (position: number, direction: number) => (direction > 0 ? Math.ceil(position - 0.25) : Math.floor(position + 0.25));
/** Where a drag settles: the nearest card, carried on a little by the speed it was let go at (cards per second). */
export const settleDrag = (position: number, speed: number) => Math.round(position + Math.min(4, Math.max(-4, speed * 0.2)));

/** Pulling the bar catches on each tick mark: it holds near the mark, then gives way quickly to the next. */
export function catchTicks(position: number): number {
  const ticks = position * TICKS;
  const mark = Math.round(ticks);
  return (mark + 4 * (ticks - mark) ** 3) / TICKS;
}
/** Where the bar settles when let go: two ticks toward the next project is enough to go on to it, less springs back. */
export function settlePull(from: number, position: number, speed: number): number {
  const carried = position + Math.min(1, Math.max(-1, speed * 0.1));
  return carried > from ? Math.ceil(carried - 0.35) : Math.floor(carried + 0.35);
}
