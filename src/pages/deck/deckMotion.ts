/** Easing and geometry for the homepage's loading fan and for moving between the deck and an open page. */

export type Ease = (t: number) => number;
export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const mix = (from: number, to: number, t: number) => from + (to - from) * t;
/** 0 before `from`, 1 after `to`, eased in and out between them. */
export function smoothBetween(from: number, to: number, value: number): number {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/** Seconds the background takes to glide to a stop, or back up to speed. */
export const GLIDE_S = 1.4;
/** Moves `level` (0 stopped, 1 running) toward where it should be. Pressing the button again partway turns it round without a jump. */
export const glide = (level: number, running: boolean, dt: number) => clamp01(level + (running ? dt : -dt) / GLIDE_S);

/** The same curve as CSS cubic-bezier(), so painted frames and CSS transitions stay in step. */
export function bezier(x1: number, y1: number, x2: number, y2: number): Ease {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return x => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let low = 0;
    let high = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2;
      if (at(x1, x2, mid) < x) low = mid; else high = mid;
    }
    return at(y1, y2, (low + high) / 2);
  };
}

/** Cards at this many degrees are the last to arrive as the fan opens. */
const FAN_EDGE_DEG = 100;
const inOut = bezier(0.6, 0, 0.2, 1);
/**
 * Where a card sits while the fan is `open` (0 is a closed stack, 1 is fully open). Every card leaves the stack together;
 * the ones that end near the top stop first and the outer ones sweep on, the way a paper fan opens.
 */
export function fanAngle(angle: number, open: number): number {
  if (open >= 1) return angle;
  const reach = Math.min(1, Math.abs(angle) / FAN_EDGE_DEG);
  return angle * inOut(clamp01(open / (0.55 + 0.45 * reach)));
}

export interface Rect { x: number; y: number; w: number; h: number }
export const mixRect = (from: Rect, to: Rect, t: number): Rect => ({
  x: mix(from.x, to.x, t), y: mix(from.y, to.y, t), w: mix(from.w, to.w, t), h: mix(from.h, to.h, t),
});
/** Fill `rect` with an element of a fixed size by scaling it evenly, so its text never re-wraps. What does not fit is cut from the right or bottom. */
export function fitInto(rect: Rect, width: number, height: number) {
  const scale = Math.max(rect.w / width, rect.h / height);
  return { scale, right: width - rect.w / scale, bottom: height - rect.h / scale };
}

/** A page turning over from its card, or back into it. */
export const PAGE_TURN = { ms: 1700, curve: [0.6, 0, 0.2, 1] as const };
/** The nav unrolling onto the page at the end of the loading sequence. deck.css holds the motion. */
export const NAV_UNROLL_MS = 1300;
