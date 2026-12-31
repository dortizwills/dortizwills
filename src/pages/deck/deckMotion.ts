/** Easing and geometry for the homepage's loading fan and for moving between the deck and an open page. */

export type Ease = (t: number) => number;
export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const mix = (from: number, to: number, t: number) => from + (to - from) * t;
/** 0 before `from`, 1 after `to`, eased in and out between them. */
export function smoothBetween(from: number, to: number, value: number): number {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
}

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

/** A fan-shaped window onto a `width` by `height` page, hinged below its bottom edge. 0 is shut, 1 shows the whole page. */
export function fanClip(open: number, width: number, height: number): string {
  const hinge = { x: width / 2, y: height * 1.25 };
  const widest = Math.atan2(width / 2, hinge.y - height) + 0.02;
  // Past every corner, even where the straight edges between points cut inside the arc.
  const reach = Math.hypot(width / 2, hinge.y) * 1.1;
  const steps = 12;
  const rim = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = widest * open * ((2 * i) / steps - 1);
    return `${(hinge.x + Math.sin(angle) * reach).toFixed(1)}px ${(hinge.y - Math.cos(angle) * reach).toFixed(1)}px`;
  });
  return `polygon(${[`${hinge.x.toFixed(1)}px ${hinge.y.toFixed(1)}px`, ...rim].join(',')})`;
}

/** How the left nav arrives after the fan opens. deck.css holds the motion for each. */
export type NavEntrance = 'unroll' | 'unfold' | 'swing';
/** How a page opens from the deck and returns to it. */
export type PageMove = 'turn' | 'card' | 'fan' | 'iris' | 'depth' | 'sheet';

export const pageMoves: Record<PageMove, { ms: number; curve: [number, number, number, number] }> = {
  turn: { ms: 1100, curve: [0.6, 0, 0.2, 1] },
  card: { ms: 850, curve: [0.6, 0, 0.16, 1] },
  fan: { ms: 950, curve: [0.55, 0, 0.2, 1] },
  iris: { ms: 850, curve: [0.6, 0, 0.2, 1] },
  depth: { ms: 620, curve: [0.4, 0, 0.2, 1] },
  sheet: { ms: 800, curve: [0.5, 0, 0.1, 1] },
};
export const navEntranceMs: Record<NavEntrance, number> = { unroll: 1300, unfold: 1250, swing: 1000 };
