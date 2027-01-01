/**
 * The maths behind the homepage cards' hover. Each style says where the hovered card goes and what the others do about it, as
 * a function of `lift`: 0 at rest, 1 with the hovered card fully at the front. Any moment can turn round and go back.
 */
import { ease, WHEEL, wheelAngle } from './deckWheel';

/**
 * `x` and `z` are in widths of the top card, `y` in its heights, angles in degrees. A positive `tipX` brings the bottom edge
 * forward, a negative `tipY` the right edge. `hinge` is the height `tipX` turns about: -0.5 is the card's top edge. `around`
 * moves the card round the wheel. `z` is toward the viewer. `dim` is how much darker it gets. `rise` is the top card's own hover.
 */
export interface HoverPose { around: number; x: number; y: number; z: number; tipX: number; tipY: number; turn: number; hinge: number; scale: number; dim: number; rise: number }
const FLAT: HoverPose = { around: 0, x: 0, y: 0, z: 0, tipX: 0, tipY: 0, turn: 0, hinge: 0, scale: 1, dim: 0, rise: 1 };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const smooth = (value: number) => { const x = clamp(value, 0, 1); return x * x * (3 - 2 * x); };
const between = (value: number, from: number, to: number) => smooth((value - from) / (to - from));
/** Rises to 1 at `peak` and back to 0 at the end. */
const hump = (value: number, peak: number) => between(value, 0, peak) * (1 - between(value, peak, 1));

/** Where the pointer is on the hovered card, -1 to 1 each way from its middle. */
export interface Pointer { x: number; y: number }

/** Written for a hovered card to the right of the top one; the left mirrors it. */
interface Style {
  /** The hovered card. `at` is its place, 1 beside the top card. `calm` drops to 0 as the wheel turns, to skip any swing out. */
  hovered: (lift: number, at: number, calm: number, pointer: Pointer) => Partial<HoverPose>;
  /** Every other card: `place` is where it is, 0 on top and negative on the far side, and `at` is the hovered one. */
  others: (lift: number, place: number, at: number) => Partial<HoverPose>;
  /** Cards rise by how near the pointer is, not one at a time. */
  near?: boolean;
  /** The hovered card follows the pointer about. */
  follows?: boolean;
}

/** Full size, for a card that is small on the wheel. */
const FULL = 1 / WHEEL.others;
/** What a card over the hovered one feels: all of it next to the hovered card, and `passOn` as much for each card after that. */
const felt = (place: number, at: number, passOn: number) => (place >= at ? 0 : passOn ** Math.max(0, at - place - 1) * Math.min(1, at - place));
const top = (place: number) => Math.max(0, 1 - Math.abs(place));

interface Slip {
  /** How far the top card is pushed as the other slips past, and where it then rests. */
  push: number; rest: number;
  /** How far its edge lifts on the way. */
  tip: number;
  /** How far the hovered card goes out to get round the edge: the less the top card gives, the further. */
  out: number;
  /** Where the hovered card ends up, in degrees round the wheel, and its size. */
  to?: number; size?: number;
  /** The top card's turn on the way, and where it rests. */
  turn?: number; restTurn?: number;
  passOn?: number;
  more?: (lift: number, at: number) => Partial<HoverPose>;
}
/** Option 7: the cards press until the hovered one slips past the edge and comes out on top. */
const slip = ({ push, rest, tip, out, to = 0, size = 1.36, turn = 0, restTurn = 0, passOn = 0.35, more }: Slip): Style => ({
  hovered: (lift, _, calm) => ({
    scale: 1 + 0.12 * between(lift, 0, 0.35) + (size - 1.12) * between(lift, 0.5, 1), tipY: -34 * hump(lift, 0.42) * calm,
    x: out * hump(lift, 0.5) * calm - (to ? 0 : 0.08) * between(lift, 0.5, 1), y: -0.06 * between(lift, 0.5, 1), around: -to * between(lift, 0.5, 1),
  }),
  others: (lift, place, at) => {
    const share = felt(place, at, passOn);
    const extra = more?.(lift, at) ?? {};
    const shoved = between(lift, 0.15, 0.5);
    const settled = between(lift, 0.5, 1);
    return {
      tipY: -tip * hump(lift, 0.42) * share, z: 0.04 * hump(lift, 0.42) * share, x: (-push * shoved + (push - rest) * settled) * share,
      turn: (turn * shoved + (restTurn - turn) * settled) * share, around: (extra.around ?? 0) * share, scale: 1 + ((extra.scale ?? 1) - 1) * share * top(place),
    };
  },
});

export const HOVER = {
  /** Option 7 as first shown. */
  slip: slip({ push: 0.15, rest: 0.1, tip: 24, out: 0.17 }),
  /** Less push. */
  less1: slip({ push: 0.08, rest: 0.05, tip: 15, out: 0.21 }),
  less2: slip({ push: 0.045, rest: 0.025, tip: 9, out: 0.235 }),
  less3: slip({ push: 0.02, rest: 0.01, tip: 4, out: 0.255 }),
  /** More push: a good way over, most of the way, and right round to the far side. */
  more1: slip({ push: 0.17, rest: 0.26, tip: 24, out: 0.16, to: 6, size: 1.42, passOn: 0.5 }),
  more2: slip({ push: 0.18, rest: 0.48, tip: 26, out: 0.16, to: 13, size: 1.55, restTurn: -5, passOn: 0.6 }),
  more3: slip({ push: 0.16, rest: 0, tip: 26, out: 0.17, to: wheelAngle(1), size: 1.66, passOn: 0.75, more: lift => ({ around: -24 * between(lift, 0.45, 1), scale: 1 - 0.36 * between(lift, 0.45, 1) }) }),
  /** The top card keeps its place: only the side the other card comes by gives way, and it returns to exactly where it was. */
  stay1: slip({ push: 0, rest: 0, tip: 20, out: 0.27 }),
  stay2: slip({ push: 0, rest: 0, tip: 0, turn: -5, restTurn: 0, out: 0.3 }),
  stay3: slip({ push: 0.07, rest: 0, tip: 10, out: 0.22 }),

  /** The whole wheel rolls round until the hovered card is in the main slot, and rolls back. */
  roll: {
    // A gap opens between the two as they trade size, so they don't cut through each other.
    hovered: (lift, at, calm) => ({ around: -wheelAngle(at) * smooth(lift) + 3 * hump(lift, 0.5) * calm, scale: 1 + (FULL - 1) * 0.95 * between(lift, 0.3, 1) }),
    others: (lift, place, at) => ({ around: wheelAngle(place - at * smooth(lift)) - wheelAngle(place) - (place < at ? 3 * hump(lift, 0.5) : 0), scale: 1 - (1 - WHEEL.others) * between(lift, 0, 0.7) * top(place) }),
  },
  /** The wheel opens like a hand of cards, leaving the hovered one clear in the gap. */
  fan: {
    hovered: lift => ({ around: 1.5 * smooth(lift), scale: 1 + 0.5 * between(lift, 0.35, 1), y: -0.06 * smooth(lift) }),
    others: (lift, place, at) => ({ around: place < at ? -13 * between(lift, 0, 0.6) * 0.85 ** (at - place - 1) : 15 * between(lift, 0, 0.6) * 0.85 ** (place - at - 1), scale: 1 - 0.1 * smooth(lift) * top(place) }),
  },
  /** Cards swell as the pointer runs along the wheel, like icons in a dock. */
  dock: {
    near: true,
    hovered: lift => ({ scale: 1 + 0.55 * lift, y: -0.1 * lift }),
    others: (lift, place, at) => ({ around: (place < at ? -7 : 7) * lift * 0.7 ** (Math.abs(at - place) - 1) * Math.min(1, Math.abs(at - place)), scale: 1 - 0.3 * lift * top(place) }),
  },
  /** The card comes off the wheel and hangs from the pointer, tilting as it moves. */
  carry: {
    follows: true,
    hovered: (lift, _, calm, { x, y }) => ({
      scale: 1 + 0.45 * between(lift, 0.3, 1), x: 0.26 * hump(lift, 0.5) * calm + x * 0.16 * between(lift, 0.5, 1) - 0.06 * between(lift, 0.5, 1), y: y * 0.16 * between(lift, 0.5, 1) - 0.04 * smooth(lift),
      tipY: x * 20 * smooth(lift), tipX: -y * 20 * smooth(lift), turn: -10 * smooth(lift),
    }),
    others: () => ({}),
  },
  /** It crouches back, then leaps over the edge and lands in the main slot. */
  leap: {
    hovered: (lift, at, calm) => ({
      around: 9.5 * hump(lift, 0.42) * calm - (wheelAngle(at) - 3) * between(lift, 0.45, 1), scale: 1 - 0.1 * hump(lift, 0.22) + 0.55 * between(lift, 0.4, 1) + 0.25 * hump(between(lift, 0.35, 1), 0.5),
      y: -0.42 * hump(between(lift, 0.3, 1), 0.5), turn: 12 * hump(lift, 0.45) * calm,
    }),
    others: (lift, place) => ({ z: -0.16 * between(lift, 0.65, 1) * top(place), y: 0.05 * between(lift, 0.65, 1) * top(place), dim: 0.35 * between(lift, 0.5, 1) * top(place) }),
  },
  /** It turns edge-on, and the other half of the turn brings it face up over the top card. */
  flip: {
    hovered: (lift, at) => ({
      tipY: lift < 0.5 ? -90 * between(lift, 0, 0.5) : 90 * (1 - between(lift, 0.5, 1)), around: -(wheelAngle(at) - 4) * between(lift, 0.1, 0.9), scale: 1 + 0.6 * between(lift, 0.1, 0.9),
    }),
    others: (lift, place) => ({ scale: 1 - 0.08 * between(lift, 0.3, 1) * top(place), dim: 0.45 * between(lift, 0.3, 1) * top(place) }),
  },
  /** The two circle round each other and take each other's place. */
  swap: {
    hovered: (lift, at) => ({ around: -wheelAngle(at) * between(lift, 0.05, 1), y: 0.5 * hump(lift, 0.5), scale: 1 + (FULL * 0.96 - 1) * between(lift, 0.3, 1) }),
    others: (lift, place, at) => {
      const t = top(place);
      return { around: wheelAngle(at) * between(lift, 0.05, 1) * t, y: -0.42 * hump(lift, 0.5) * t, scale: 1 - (1 - WHEEL.others) * between(lift, 0, 0.7) * t };
    },
  },
  /** The top card folds up and away from its top edge, like a page on a wall calendar, and the hovered card moves in. */
  calendar: {
    hovered: (lift, at) => ({ around: -wheelAngle(at) * between(lift, 0.38, 1), scale: 1 + (FULL * 0.97 - 1) * between(lift, 0.4, 1) }),
    others: (lift, place) => ({ tipX: -87 * between(lift, 0, 0.52) * top(place), hinge: -0.5, dim: 0.5 * between(lift, 0.15, 0.52) * top(place) }),
  },
  /** The top card drops out of the bottom, and the hovered card slides into the empty slot. */
  drop: {
    hovered: (lift, at) => ({ around: -wheelAngle(at) * between(lift, 0.25, 1), scale: 1 + (FULL * 0.97 - 1) * between(lift, 0.25, 1) }),
    others: (lift, place) => ({ y: 1.75 * between(lift, 0, 0.75) * top(place), turn: -9 * between(lift, 0, 0.75) * top(place), scale: 1 - 0.1 * between(lift, 0, 0.7) * top(place) }),
  },
  /** Everything else falls back into the dark while the hovered card comes right up to you. */
  dive: {
    hovered: (lift, at, calm) => ({ around: 5 * hump(lift, 0.45) * calm - (wheelAngle(at) - 2) * between(lift, 0.45, 1), scale: 1 + (FULL * 0.98 - 1) * between(lift, 0.4, 1) }),
    others: lift => ({ scale: 1 - 0.34 * between(lift, 0, 0.7), dim: 0.65 * between(lift, 0, 0.7) }),
  },
} satisfies Record<string, Style>;
export type HoverStyle = keyof typeof HOVER;
const styleOf = (name: HoverStyle): Style => HOVER[name];
export const isNear = (name: HoverStyle) => !!styleOf(name).near;
export const follows = (name: HoverStyle) => !!styleOf(name).follows;

/** The top card has nothing over it, so it only rises. */
const TOP = { y: -0.065, scale: 0.1 };
/** Seconds a card takes to come most of the way; it settles in about a second. */
const LIFT_S = 0.4;
/** The same for cards that answer the pointer as it moves. */
const NEAR_S = 0.2;
/** Seconds a card's swing takes to fade when the wheel turns. */
const CALM_S = 0.12;
/** In a dock, cards this many degrees round the wheel from the pointer stay small. */
const NEAR_DEG = 21;
/** Cards at the front stack from here, above every card on the wheel. */
const LIFTED_LAYER = 45;

export interface Lifted { lift: number; speed: number }
export const LOWERED: Lifted = { lift: 0, speed: 0 };
/** Move a card `dt` seconds toward `goal`: 0 down, 1 up. */
export function liftToward(style: HoverStyle, before: Lifted, goal: number, dt: number): Lifted {
  const [lift, speed] = ease(before.lift, goal, before.speed, dt, isNear(style) ? NEAR_S : LIFT_S);
  return Math.abs(lift - goal) < 0.001 && Math.abs(speed) < 0.01 ? { lift: goal, speed: 0 } : { lift, speed };
}
/** How far up a card is for a pointer this many degrees away from it round the wheel. */
export const nearness = (degrees: number) => smooth(1 - Math.abs(degrees) / NEAR_DEG);
export const calmToward = (calm: number, still: boolean, dt: number) => {
  const goal = still ? 1 : 0;
  const next = calm + (goal - calm) * (1 - Math.exp(-dt / CALM_S));
  return Math.abs(next - goal) < 0.002 ? goal : next;
};

/** Add a pose for the right to `pose`, by `side`: -1 mirrors it, and between -1 and 1 it fades out. */
function add(pose: HoverPose, more: Partial<HoverPose>, side: number, amount = 1) {
  const m = { ...FLAT, ...more };
  const [across, much] = [side * amount, Math.abs(side) * amount];
  pose.around += m.around * across; pose.x += m.x * across; pose.tipY += m.tipY * across; pose.turn += m.turn * across;
  pose.y += m.y * much; pose.z += m.z * much; pose.tipX += m.tipX * much;
  pose.scale *= 1 + (m.scale - 1) * much;
  pose.dim = Math.max(pose.dim, m.dim * much);
  if (m.hinge) pose.hinge = m.hinge;
}

export interface Wheel {
  /** Places from the top of the wheel, negative to the left, and how large the wheel shows each card. */
  offsets: number[]; sizes: number[];
  lifts: number[];
  calm?: number;
  pointer?: Pointer;
  /** The card that was clicked and is on its way to the main slot. It keeps its size until the slot gives it that. */
  arriving?: number;
}
/** How far card `i` is from its place on the wheel. */
export function hoverPose(name: HoverStyle, i: number, { offsets, sizes, lifts, calm = 1, pointer = { x: 0, y: 0 }, arriving = -1 }: Wheel): HoverPose {
  const style = styleOf(name);
  const pose = { ...FLAT };
  const side = clamp(offsets[i], -1, 1);
  if (lifts[i] > 0) {
    const mirror = Math.sign(offsets[i]) || 1;
    const own = style.hovered(lifts[i], Math.abs(offsets[i]), calm, { x: pointer.x * mirror, y: pointer.y });
    add(pose, own, side);
    if (i === arriving) pose.scale = Math.max(1, WHEEL.others * (own.scale ?? 1) / sizes[i]);
    else {
      const rise = smooth(lifts[i]) * (1 - Math.abs(side));
      pose.y += TOP.y * rise;
      pose.rise = 1 + TOP.scale * rise;
    }
  }
  lifts.forEach((lift, k) => {
    if (k === i || lift <= 0) return;
    const to = Math.sign(offsets[k]) || 1;
    add(pose, style.others(lift, offsets[i] * to, Math.abs(offsets[k])), clamp(offsets[k], -1, 1), 1 - lifts[i]);
  });
  return pose;
}

/** At the front: a card goes over the others halfway, when it is clear of them. One on its way to the main slot stays there. */
export const isOver = (lift: number, arriving: boolean) => lift > (arriving ? 0.02 : 0.5);
export const hoverLayer = (layer: number, lift: number, arriving: boolean) => (isOver(lift, arriving) ? LIFTED_LAYER + Math.round(lift * 4) : layer);
