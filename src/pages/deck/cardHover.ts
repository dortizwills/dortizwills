/**
 * The maths behind the homepage cards' hover: the cards lying over the hovered one make room, and it comes up through the
 * gap to the top. Every pose is a function of `lift`, 0 at rest and 1 fully up, so it can turn round at any moment and
 * retrace its steps. The stacking order changes halfway, when the cards are clear of each other, so nothing pops through.
 */
import { ease } from './deckWheel';

export type HoverStyle = 'slide' | 'lean' | 'step' | 'shuffle';

/** Distances are in card widths (`x`) and heights (`y`) of the top card, angles in degrees. `x` and `turn` are for a hovered card on the right; the left mirrors them. */
interface Recipe {
  /** How the card above makes room. `dim` is how much darker it gets. */
  above: { x: number; y: number; turn: number; scale: number; dim: number };
  /** How far the hovered card swings out before it goes over. */
  out: number;
  /** Where the hovered card ends up. */
  up: { x: number; y: number; turn: number; scale: number };
}

export const HOVER: Record<HoverStyle, Recipe> = {
  /** The cards above slide along, like cards spread on a table. */
  slide: { above: { x: -0.15, y: 0, turn: 0, scale: 1, dim: 0 }, out: 0.1, up: { x: -0.06, y: -0.08, turn: 0, scale: 1.32 } },
  /** The cards above tip back, as if the hovered one shouldered them aside. */
  lean: { above: { x: -0.12, y: -0.03, turn: -6, scale: 1, dim: 0 }, out: 0.15, up: { x: -0.06, y: -0.08, turn: -5, scale: 1.32 } },
  /** The cards above shrink back into the dark and the hovered one takes the light. */
  step: { above: { x: -0.07, y: -0.03, turn: 0, scale: 0.86, dim: 0.4 }, out: 0.12, up: { x: -0.12, y: -0.12, turn: -11, scale: 1.5 } },
  /** The hovered card is drawn out from under the pile and laid on top. The cards above barely give. */
  shuffle: { above: { x: -0.04, y: 0, turn: -1.2, scale: 1, dim: 0 }, out: 0.24, up: { x: -0.17, y: -0.08, turn: -7, scale: 1.4 } },
};
/** The top card has nothing over it, so it only rises. */
const TOP = { x: 0, y: -0.065, turn: 0, scale: 1.1 };
/** Each card further from the hovered one gives this much of what the one before it did. */
const PASS_ON = 0.4;
/** Seconds a card takes to rise most of the way; it settles in about a second. */
const LIFT_S = 0.4;
/** Seconds the swing out takes to fade when the wheel turns. */
const CALM_S = 0.12;
/** Lifted cards stack from here, above every card on the wheel. */
const LIFTED_LAYER = 45;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const smooth = (value: number) => { const x = clamp(value, 0, 1); return x * x * (3 - 2 * x); };
/** The cards above are out of the way by halfway; the hovered card grows after that. */
const madeRoom = (lift: number) => smooth(lift / 0.5);
const risen = (lift: number) => smooth((lift - 0.4) / 0.6);
const swing = (lift: number) => Math.sin(Math.PI * clamp(lift, 0, 1));

export interface Lifted { lift: number; speed: number }
export const LOWERED: Lifted = { lift: 0, speed: 0 };
/** Move a card `dt` seconds toward being up or down. */
export function liftToward({ lift, speed }: Lifted, up: boolean, dt: number): Lifted {
  const goal = up ? 1 : 0;
  const [value, rate] = ease(lift, goal, speed, dt, LIFT_S);
  return Math.abs(value - goal) < 0.001 && Math.abs(rate) < 0.01 ? { lift: goal, speed: 0 } : { lift: value, speed: rate };
}
export const calmToward = (calm: number, still: boolean, dt: number) => {
  const next = calm + ((still ? 1 : 0) - calm) * (1 - Math.exp(-dt / CALM_S));
  return Math.abs(next - (still ? 1 : 0)) < 0.002 ? (still ? 1 : 0) : next;
};

export interface HoverPose { x: number; y: number; turn: number; scale: number; dim: number }

/**
 * How far card `i` is from its place on the wheel. `offsets` are places from the top of the wheel, negative to the left;
 * `calm` is 1 while the wheel is still and 0 while it turns, when a card should not swing out on its way to the top.
 */
export function hoverPose(style: HoverStyle, i: number, offsets: number[], lifts: number[], calm = 1): HoverPose {
  const { above, out, up } = HOVER[style];
  const side = clamp(offsets[i], -1, 1);
  const [own, away] = [risen(lifts[i]), Math.abs(side)];
  const raise = (key: 'y' | 'scale', rest: number) => own * (TOP[key] + (up[key] - TOP[key]) * away - rest);
  const pose = {
    x: side * (own * up.x + swing(lifts[i]) * out * calm),
    y: raise('y', 0), turn: side * own * up.turn, scale: 1 + raise('scale', 1), dim: 0,
  };
  lifts.forEach((lift, k) => {
    if (k === i || lift <= 0) return;
    const from = clamp(offsets[k], -1, 1);
    // Places between this card and the lifted one, on the side the top card is.
    const apart = (offsets[k] - offsets[i]) * Math.sign(offsets[k]);
    if (apart <= 0) return;
    const give = madeRoom(lift) * (apart < 1 ? apart : PASS_ON ** (apart - 1)) * (1 - lifts[i]);
    pose.x += from * give * above.x;
    pose.turn += from * give * above.turn;
    pose.y += Math.abs(from) * give * above.y;
    pose.scale *= 1 + Math.abs(from) * give * (above.scale - 1);
    pose.dim = Math.max(pose.dim, Math.abs(from) * give * above.dim);
  });
  return pose;
}

/** Stacking order. Halfway up a card goes over the others; one on its way to the top of the wheel stays over them as it settles. */
export const hoverLayer = (layer: number, lift: number, arriving: boolean) =>
  (lift > (arriving ? 0.02 : 0.5) ? LIFTED_LAYER + Math.round(lift * 4) : layer);
