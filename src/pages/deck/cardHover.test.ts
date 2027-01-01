import { describe, expect, it } from 'vitest';
import { HOVER, hoverLayer, hoverPose, isNear, liftToward, LOWERED, nearness, type HoverStyle } from './cardHover';
import { cardPose, WHEEL, wheelAngle } from './deckWheel';

const styles = Object.keys(HOVER) as HoverStyle[];
const RATIO = 0.68;
const PERSPECTIVE = 1.15;
const top = [{ at: 0, size: 1, speed: 0 }];
const rad = (degrees: number) => degrees * Math.PI / 180;
const spin = (x: number, y: number, by: number): [number, number] => [x * Math.cos(rad(by)) - y * Math.sin(rad(by)), x * Math.sin(rad(by)) + y * Math.cos(rad(by))];
const offsets = [-2, -1, 0, 1, 2];
const sizes = offsets.map(offset => (offset ? WHEEL.others : 1));
const wheel = (at: number, lift: number) => ({ offsets, sizes, lifts: offsets.map(offset => (offset === at ? lift : 0)) });
const pose = (style: HoverStyle, place: number, at: number, lift: number) => hoverPose(style, offsets.indexOf(place), wheel(at, lift));

/** Corners of a card on screen, in card widths from the middle of the main slot. */
function corners(style: HoverStyle, place: number, at: number, lift: number) {
  const { angle, scale } = cardPose(place, 0, 17, top);
  const p = pose(style, place, at, lift);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
    const pivot = p.hinge * RATIO;
    const [a, b] = [x * scale / 2, y * scale * RATIO / 2 - pivot];
    const [down, near] = [b * Math.cos(rad(p.tipX)) + pivot, b * Math.sin(rad(p.tipX))];
    const across = a * Math.cos(rad(p.tipY)) + near * Math.sin(rad(p.tipY));
    const depth = PERSPECTIVE / (PERSPECTIVE - p.z + a * Math.sin(rad(p.tipY)) - near * Math.cos(rad(p.tipY)));
    const [c, d] = spin(across, down, p.turn).map(value => value * depth * p.scale);
    const [e, f] = spin(c + p.x, d + p.y * RATIO - WHEEL.radius, angle + p.around);
    return [e, f + WHEEL.radius];
  });
}
/** How deep two cards overlap, in card widths: 0 or less when they are clear of each other. */
function overlap(a: number[][], b: number[][]) {
  const axes = [a, b].flatMap(box => box.map((from, i) => { const to = box[(i + 1) % 4]; const [x, y] = [to[0] - from[0], to[1] - from[1]]; const l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }));
  return Math.min(...axes.map(([x, y]) => {
    const span = (box: number[][]) => { const at = box.map(corner => corner[0] * x + corner[1] * y); return [Math.min(...at), Math.max(...at)]; };
    const [p, q] = [span(a), span(b)];
    return Math.min(p[1], q[1]) - Math.max(p[0], q[0]);
  }));
}
const middle = (box: number[][]) => box.reduce((sum, corner) => sum + corner[0] / 4, 0);

describe('card hover', () => {
  it.each(styles.filter(style => !isNear(style)))('%s: the hovered card is clear of the top card when it goes over', style => {
    for (const at of [-1, 1]) expect(overlap(corners(style, at, at, 0.5), corners(style, 0, at, 0.5))).toBeLessThan(0.012);
  });
  it.each(styles)('%s: everything is in place at rest, and left mirrors right', style => {
    offsets.forEach(place => expect(pose(style, place, 1, 0)).toMatchObject({ around: 0, x: 0, y: 0, scale: 1, dim: 0 }));
    for (const lift of [0.3, 0.7, 1]) {
      const [right, left] = [pose(style, 0, 1, lift), pose(style, 0, -1, lift)];
      expect(left.around).toBeCloseTo(-right.around);
      expect(left.x).toBeCloseTo(-right.x);
      expect(left.scale).toBeCloseTo(right.scale);
    }
  });
  it('pushes the top card less in A, more in B, and not at all in the end in C', () => {
    const shift = (style: HoverStyle) => Math.abs(middle(corners(style, 0, 1, 1)));
    const order: HoverStyle[] = ['less3', 'less2', 'less1', 'slip', 'more1', 'more2', 'more3'];
    order.slice(1).forEach((style, i) => expect(shift(style)).toBeGreaterThan(shift(order[i])));
    (['stay1', 'stay2', 'stay3'] as const).forEach(style => expect(shift(style)).toBeCloseTo(0));
  });
  it('moves the top card right out of the way in B3', () => {
    expect(middle(corners('more3', 1, 1, 1))).toBeCloseTo(0, 1);
    expect(middle(corners('more3', 0, 1, 1))).toBeLessThan(-0.55);
  });
  it('a clicked card keeps its size until the main slot gives it that', () => {
    const shown = (offset: number, size: number) => size * hoverPose('slip', 0, { offsets: [offset], sizes: [size], lifts: [1], arriving: 0 }).scale;
    const before = WHEEL.others * pose('slip', 1, 1, 1).scale;
    for (const offset of [1, 0.5, 0.1, 0]) expect(shown(offset, WHEEL.others)).toBeCloseTo(before);
    expect(shown(0, 0.9)).toBeCloseTo(0.9);
    expect(hoverLayer(30, 0.1, true)).toBeGreaterThan(40);
  });
  it('a dock raises the card under the pointer most', () => {
    expect(nearness(0)).toBe(1);
    expect(nearness(wheelAngle(2) - wheelAngle(1))).toBeLessThan(0.4);
    expect(nearness(40)).toBe(0);
  });
  it.each(['slip', 'dock'] as const)('%s: settles both ways without overshooting', style => {
    for (const dt of [1 / 120, 1 / 60, 1 / 20]) {
      let card = LOWERED;
      for (let t = 0; t < 4; t += dt) { card = liftToward(style, card, 1, dt); expect(card.lift).toBeLessThanOrEqual(1); }
      expect(card).toEqual({ lift: 1, speed: 0 });
      for (let t = 0; t < 4; t += dt) card = liftToward(style, card, 0, dt);
      expect(card).toEqual(LOWERED);
    }
  });
});
