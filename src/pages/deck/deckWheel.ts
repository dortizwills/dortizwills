/**
 * The maths behind the homepage scroll wheel. The wheel and the cards share one endless position: 0 is the first card,
 * 1 the second, and it keeps counting as the wheel goes round, so 17 on a 17-card deck is the first card again.
 */

/** Most cards ever in view: the front one and four behind it. */
const MAX_VISIBLE = 5;
/** Degrees of wheel between one card and the next on a wide wheel. */
const STEP_DEG = 14;
/** Least room for one number, in CSS px at the centre: a narrow wheel (phones) spreads its cards further apart to keep it. */
const MIN_SLOT_PX = 54;
/** Degrees between cards for a wheel of this radius. */
export const stepDegrees = (radius: number) => Math.max(STEP_DEG, Math.asin(Math.min(0.5, MIN_SLOT_PX / Math.max(1, radius))) * 180 / Math.PI);
/** Slots drawn either side of the centre: the last ones sit round the edge of the wheel. */
export const WHEEL_REACH = 7;
/** Seconds the wheel and cards take to ease most of the way to a new spot. */
export const EASE_S = 0.2;
/** A jump longer than this many cards fades across instead of leafing through every card in between. */
const LEAP = 2.5;
const FADE_OUT_S = 0.16;
const FADE_IN_S = 0.32;

export const mod = (value: number, count: number) => ((value % count) + count) % count;
/** Which card a position rests on. */
export const cardAt = (position: number, count: number) => mod(Math.round(position), count);
/** The nearest position showing card `index`, going whichever way round is shorter. */
export function nearestTurn(position: number, index: number, count: number): number {
  const ahead = mod(index - position, count);
  return position + (ahead > count / 2 ? ahead - count : ahead);
}

export interface CardPose {
  /** Place along the stack: 0 is the front, 1 the card behind it, -1 just past the front. */
  slot: number;
  opacity: number;
}
const smooth = (value: number) => { const x = Math.min(1, Math.max(0, value)); return x * x * (3 - 2 * x); };
/**
 * Where a card sits for a deck position. Every card stays on the one line of the stack: it comes forward from the back,
 * and once past the front it moves a single step further while fading out. Going back is the same path in reverse.
 */
export function cardPose(index: number, position: number, count: number): CardPose {
  if (count < 2) return { slot: 0, opacity: 1 };
  const slot = mod(index - position + 1, count) - 1;
  const back = Math.min(MAX_VISIBLE, count - 1);
  return { slot, opacity: slot < 0 ? 1 - smooth(-slot / 0.85) : 1 - smooth(slot - back + 1) };
}

/** Critically damped spring: eases in and out, never overshoots, and takes a new target mid-move without a jolt. */
export function ease(value: number, target: number, velocity: number, dt: number, time = EASE_S): [value: number, velocity: number] {
  const omega = 2 / time;
  const decay = Math.exp(-omega * dt);
  const offset = value - target;
  const carry = (velocity + omega * offset) * dt;
  return [target + (offset + carry) * decay, (velocity - omega * carry) * decay];
}

export interface DeckMotion {
  /** Where the wheel is, and its speed in cards per second. */
  wheel: number; wheelSpeed: number;
  /** Where the cards are. They only part from the wheel to skip over a long jump. */
  cards: number; cardSpeed: number;
  /** 1 is fully shown; dips to 0 to hide the skip. */
  shown: number;
}
export const restAt = (position: number): DeckMotion => ({ wheel: position, wheelSpeed: 0, cards: position, cardSpeed: 0, shown: 1 });
export const isResting = (motion: DeckMotion, target: number) =>
  motion.shown === 1 && [motion.wheel - target, motion.cards - target].every(gap => Math.abs(gap) < 0.002)
  && Math.abs(motion.wheelSpeed) < 0.02 && Math.abs(motion.cardSpeed) < 0.02;

/** Move the wheel and cards `dt` seconds toward `target`. */
export function advance(motion: DeckMotion, target: number, dt: number): DeckMotion {
  const [wheel, wheelSpeed] = ease(motion.wheel, target, motion.wheelSpeed, dt);
  const gap = target - motion.cards;
  if (Math.abs(gap) > LEAP) {
    const shown = Math.max(0, motion.shown - dt / FADE_OUT_S);
    if (shown > 0) return { ...motion, wheel, wheelSpeed, shown };
    // Out of sight: pick up one card short of the target and ease in from there.
    return { wheel, wheelSpeed, cards: target - Math.sign(gap), cardSpeed: 0, shown };
  }
  const [cards, cardSpeed] = ease(motion.cards, target, motion.cardSpeed, dt);
  return { wheel, wheelSpeed, cards, cardSpeed, shown: Math.min(1, motion.shown + dt / FADE_IN_S) };
}

/** Where a free scroll settles: past a quarter of a card it goes on to the next one, so it never drops back against the scroll. Less than that is a nudge. */
export const settleScroll = (position: number, direction: number) => (direction > 0 ? Math.ceil(position - 0.25) : Math.floor(position + 0.25));
/** Where a drag settles: the nearest card, carried on a little by the speed it was let go at (cards per second). */
export const settleDrag = (position: number, speed: number) => Math.round(position + Math.min(4, Math.max(-4, speed * 0.2)));

/** A slot on the face of the wheel, `offset` cards from the centre; x is a fraction of the wheel's radius. */
export function wheelSlot(offset: number, degrees: number): { x: number; squeeze: number } {
  const angle = Math.min(90, Math.max(-90, offset * degrees)) * Math.PI / 180;
  return { x: Math.sin(angle), squeeze: Math.cos(angle) };
}
/** The reverse: how many cards from the centre a point on the wheel is. */
export const slotAtPoint = (x: number, degrees: number) => Math.asin(Math.min(1, Math.max(-1, x))) * 180 / Math.PI / degrees;
