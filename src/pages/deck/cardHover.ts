/**
 * The maths behind the homepage cards' hover: the hovered card pulls straight forward until it meets the card lying over it,
 * then the two act on each other. A card's pose comes from two numbers. `lift` is how far the hovered card has come, 0 to 1.
 * `press` follows it once the cards touch, and is how hard they push. Both can turn round at any moment.
 */
import { ease } from './deckWheel';

export type HoverStyle = 'press' | 'ripple' | 'cushion' | 'repel' | 'prop' | 'bump' | 'slip' | 'trade';

/**
 * `x` and `z` are in widths of the top card, `y` in its heights, angles in degrees. A positive `tipX` brings the bottom edge
 * forward, a negative `tipY` the right edge. `z` is toward the viewer. `dim` is how much darker the card gets.
 */
export interface HoverPose { x: number; y: number; z: number; tipX: number; tipY: number; turn: number; wide: number; tall: number; scale: number; dim: number }
const FLAT: HoverPose = { x: 0, y: 0, z: 0, tipX: 0, tipY: 0, turn: 0, wide: 1, tall: 1, scale: 1, dim: 0 };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const smooth = (value: number) => { const x = clamp(value, 0, 1); return x * x * (3 - 2 * x); };
const between = (value: number, from: number, to: number) => smooth((value - from) / (to - from));
/** Rises to 1 at `peak` and back to 0 at the end. */
const hump = (value: number, peak: number) => between(value, 0, peak) * (1 - between(value, peak, 1));

/** Everything about one hover, for a hovered card to the right of the top one. The left mirrors it. */
interface Style {
  /** How far the hovered card has come when the cards touch. */
  touch: number;
  /** How springy the push is: 1 settles without a bounce, less wobbles. */
  damping: number;
  /** The hovered card ends up over the others instead of pressing from below. */
  over: boolean;
  /** How much of the push each further card passes on. */
  passOn: number;
  /** How much later, in `lift`, the push reaches each further card. */
  delay: number;
  hovered: (lift: number, press: number, calm: number) => Partial<HoverPose>;
  above: (lift: number, press: number) => Partial<HoverPose>;
}
const forward = (lift: number, by: number) => 1 + by * between(lift, 0, 0.75);
const base = { touch: 0.3, damping: 1, over: false, passOn: 0.35, delay: 0 };

export const HOVER: Record<HoverStyle, Style> = {
  /** The hovered card's edge is pressed back, and the edge of the card on top is pressed forward. They hold there. */
  press: {
    ...base,
    hovered: (lift, press) => ({ scale: forward(lift, 0.42), tipY: -36 * press, x: 0.11 * press }),
    above: (_, press) => ({ tipY: -25 * press, z: 0.03 * press, x: -0.03 * press }),
  },
  /** The push runs on through the pile, one card after another. */
  ripple: {
    ...base, touch: 0.2, passOn: 0.85, delay: 0.13,
    hovered: (lift, press) => ({ scale: forward(lift, 0.36), tipY: -26 * press, x: 0.07 * press }),
    above: (_, press) => ({ tipY: -20 * press, x: -0.09 * press, turn: -2 * press }),
  },
  /** Soft cards: both squash where they meet, then wobble back. */
  cushion: {
    ...base, damping: 0.32,
    hovered: (lift, press) => ({ scale: forward(lift, 0.4), wide: 1 - 0.17 * press, tall: 1 + 0.12 * press, x: 0.1 * press }),
    above: (_, press) => ({ wide: 1 - 0.13 * press, tall: 1 + 0.08 * press, x: -0.07 * press }),
  },
  /** They never touch. The card on top floats away as the hovered one gets near, like magnets. */
  repel: {
    ...base, touch: 0.05, damping: 0.6,
    hovered: (lift, press) => ({ scale: forward(lift, 0.24), x: 0.22 * press, y: 0.03 * press, turn: 3 * press }),
    above: (_, press) => ({ x: -0.17 * press, y: -0.05 * press, turn: -3 * press }),
  },
  /** The hovered card props the one on top open from below, like the stand of a picture frame. */
  prop: {
    ...base,
    hovered: (lift, press) => ({ scale: forward(lift, 0.42), tipX: 38 * press, x: 0.07 * press }),
    above: (_, press) => ({ tipX: 32 * press, y: -0.07 * press }),
  },
  /** One knock: the card on top is bumped forward and floats back down, and the hovered card recoils. */
  bump: {
    ...base, touch: 0.25, damping: 0.55,
    hovered: (lift, press, calm) => ({ scale: 1 + 0.5 * between(lift, 0, 0.45) - 0.22 * between(lift, 0.45, 1), tipY: -34 * hump(lift, 0.55) * calm - 4 * press, x: 0.13 * hump(lift, 0.6) * calm + 0.05 * press }),
    above: (lift, press) => ({ z: 0.14 * hump(lift, 0.6), tipY: -26 * hump(lift, 0.6) - 3 * press, y: -0.05 * hump(lift, 0.6), x: -0.06 * hump(lift, 0.6) }),
  },
  /** They press until the hovered card slips past the edge and comes out on top. */
  slip: {
    ...base, over: true,
    hovered: (lift, _, calm) => ({ scale: 1 + 0.12 * between(lift, 0, 0.35) + 0.24 * between(lift, 0.5, 1), tipY: -34 * hump(lift, 0.42) * calm, x: 0.17 * hump(lift, 0.5) * calm - 0.08 * between(lift, 0.5, 1), y: -0.06 * between(lift, 0.5, 1) }),
    above: lift => ({ tipY: -24 * hump(lift, 0.42), z: 0.04 * hump(lift, 0.42), x: -0.15 * between(lift, 0.15, 0.5) + 0.05 * between(lift, 0.5, 1) }),
  },
  /** They pivot round the edge they share, like a revolving door, and swap depth. */
  trade: {
    ...base, over: true,
    hovered: (lift, _, calm) => ({ scale: 1 + 0.08 * between(lift, 0, 0.3) + 0.42 * between(lift, 0.5, 1), tipY: (-46 * hump(lift, 0.5)) * calm + 10 * between(lift, 0.6, 1), x: 0.13 * hump(lift, 0.5) * calm - 0.12 * between(lift, 0.5, 1), y: -0.08 * between(lift, 0.5, 1) }),
    above: lift => ({ tipY: -20 * hump(lift, 0.35) + 26 * between(lift, 0.4, 1), x: -0.13 * between(lift, 0.1, 0.5), scale: 1 - 0.12 * between(lift, 0.3, 1), dim: 0.3 * between(lift, 0.4, 1) }),
  },
};
/** The top card has nothing over it, so it only rises. */
const TOP = { y: -0.065, scale: 0.1 };
/** Seconds a card takes to come most of the way; it settles in about a second. */
const LIFT_S = 0.4;
/** Seconds a card's swing takes to fade when the wheel turns. */
const CALM_S = 0.12;
/** How fast the push answers, in radians a second. */
const PRESS_RATE = 11;
/** Cards that come out on top stack from here, above every card on the wheel. */
const LIFTED_LAYER = 45;

export interface Lifted { lift: number; speed: number; press: number; pressSpeed: number }
export const LOWERED: Lifted = { lift: 0, speed: 0, press: 0, pressSpeed: 0 };
export const raised = (up: boolean): Lifted => (up ? { ...LOWERED, lift: 1, press: 1 } : LOWERED);

/** Move a card `dt` seconds toward being up or down. */
export function liftToward(style: HoverStyle, before: Lifted, up: boolean, dt: number): Lifted {
  const { touch, damping } = HOVER[style];
  const goal = up ? 1 : 0;
  const [lift, speed] = ease(before.lift, goal, before.speed, dt, LIFT_S);
  const push = between(lift, touch, 0.9);
  let { press, pressSpeed } = before;
  // Small steps keep the spring steady on a slow frame.
  const steps = Math.ceil(dt / 0.008);
  for (let i = 0; i < steps; i++) {
    pressSpeed += (PRESS_RATE ** 2 * (push - press) - 2 * damping * PRESS_RATE * pressSpeed) * (dt / steps);
    press += pressSpeed * (dt / steps);
  }
  const settled = Math.abs(lift - goal) < 0.001 && Math.abs(speed) < 0.01 && Math.abs(press - goal) < 0.002 && Math.abs(pressSpeed) < 0.02;
  return settled ? raised(up) : { lift, speed, press, pressSpeed };
}
export const isRaised = ({ lift, press }: Lifted, up: boolean) => lift === (up ? 1 : 0) && press === lift;
export const calmToward = (calm: number, still: boolean, dt: number) => {
  const goal = still ? 1 : 0;
  const next = calm + (goal - calm) * (1 - Math.exp(-dt / CALM_S));
  return Math.abs(next - goal) < 0.002 ? goal : next;
};

/** Add a pose for the right to `pose`, by `side`: -1 mirrors it, and between -1 and 1 it fades out. */
function add(pose: HoverPose, more: Partial<HoverPose>, side: number, amount = 1) {
  const m = { ...FLAT, ...more };
  const [across, much] = [side * amount, Math.abs(side) * amount];
  pose.x += m.x * across; pose.tipY += m.tipY * across; pose.turn += m.turn * across;
  pose.y += m.y * much; pose.z += m.z * much; pose.tipX += m.tipX * much;
  pose.wide *= 1 + (m.wide - 1) * much; pose.tall *= 1 + (m.tall - 1) * much; pose.scale *= 1 + (m.scale - 1) * much;
  pose.dim = Math.max(pose.dim, m.dim * much);
}

/**
 * How far card `i` is from its place on the wheel. `offsets` are places from the top of the wheel, negative to the left;
 * `calm` is 1 while the wheel is still and 0 while it turns, when a card should not swing on its way to the top.
 */
export function hoverPose(style: HoverStyle, i: number, offsets: number[], cards: Lifted[], calm = 1): HoverPose {
  const { hovered, above, touch, passOn, delay } = HOVER[style];
  const pose = { ...FLAT };
  const own = cards[i];
  const side = clamp(offsets[i], -1, 1);
  if (own.lift > 0 || own.press) {
    add(pose, hovered(own.lift, own.press, calm), side);
    const rise = smooth(own.lift) * (1 - Math.abs(side));
    pose.y += TOP.y * rise;
    pose.scale *= 1 + TOP.scale * rise;
  }
  cards.forEach(({ lift, press }, k) => {
    if (k === i || (lift <= 0 && !press)) return;
    // Places between this card and the hovered one, on the side the top card is.
    const apart = (offsets[k] - offsets[i]) * Math.sign(offsets[k]);
    if (apart <= 0) return;
    const late = delay * Math.max(0, apart - 1);
    const reached = late ? press * between(lift, touch + late, Math.min(1, 0.75 + late)) : press;
    add(pose, above(lift, reached), clamp(offsets[k], -1, 1), (apart < 1 ? apart : passOn ** (apart - 1)) * (1 - own.lift));
  });
  return pose;
}

/** Stacking order. A card that comes out on top goes over halfway, when the cards are clear of each other. One on its way to the top of the wheel stays there as it settles. */
export const hoverLayer = (style: HoverStyle, layer: number, lift: number, arriving: boolean) =>
  (HOVER[style].over && lift > (arriving ? 0.02 : 0.5) ? LIFTED_LAYER + Math.round(lift * 4) : layer);
