import { describe, expect, it } from 'vitest';
import { HOVER, hoverLayer, hoverPose, liftToward, LOWERED, type HoverStyle } from './cardHover';
import { cardPose, WHEEL } from './deckWheel';

const styles = Object.keys(HOVER) as HoverStyle[];
const RATIO = 0.68;
const total = 17;
const top = [{ at: 0, size: 1, speed: 0 }];
const rad = (degrees: number) => degrees * Math.PI / 180;

/** Corners of card `i` on screen, in card widths from the middle of the top card. */
function corners(style: HoverStyle, i: number, offsets: number[], lifts: number[]) {
  const { angle, scale } = cardPose(offsets[i], 0, total, top);
  const pose = hoverPose(style, i, offsets, lifts);
  const size = scale * pose.scale;
  const turn = (x: number, y: number, by: number): [number, number] => [x * Math.cos(rad(by)) - y * Math.sin(rad(by)), x * Math.sin(rad(by)) + y * Math.cos(rad(by))];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
    const [a, b] = turn(x * size / 2, y * size * RATIO / 2, pose.turn);
    const [c, d] = turn(a + pose.x, b + pose.y * RATIO - WHEEL.radius, angle);
    return [c, d + WHEEL.radius];
  });
}
/** How deep two cards overlap, in card widths: 0 or less when they are clear of each other. */
function overlap(a: number[][], b: number[][]) {
  const axes = [a, b].flatMap(box => [0, 1].map(i => { const [x, y] = [box[i + 1][0] - box[i][0], box[i + 1][1] - box[i][1]]; const l = Math.hypot(x, y); return [-y / l, x / l]; }));
  return Math.min(...axes.map(([x, y]) => {
    const span = (box: number[][]) => { const at = box.map(corner => corner[0] * x + corner[1] * y); return [Math.min(...at), Math.max(...at)]; };
    const [p, q] = [span(a), span(b)];
    return Math.min(p[1], q[1]) - Math.max(p[0], q[0]);
  }));
}

describe('card hover', () => {
  const offsets = [-2, -1, 0, 1, 2];
  const lift = (at: number, value: number) => offsets.map(offset => (offset === at ? value : 0));

  it.each(styles)('%s: the cards are clear of each other when the stacking order changes', style => {
    for (const at of [-2, -1, 1, 2]) {
      const i = offsets.indexOf(at);
      const above = offsets.indexOf(at - Math.sign(at));
      const rest = lift(at, 0);
      expect(overlap(corners(style, i, offsets, rest), corners(style, above, offsets, rest))).toBeGreaterThan(0.05);
      const halfway = lift(at, 0.5);
      expect(overlap(corners(style, i, offsets, halfway), corners(style, above, offsets, halfway))).toBeLessThan(0.005);
    }
  });
  it.each(styles)('%s: mirrors left and right, and leaves everything in place at rest', style => {
    const [right, left] = [hoverPose(style, 2, offsets, lift(1, 1)), hoverPose(style, 2, offsets, lift(-1, 1))];
    expect(left.x).toBeCloseTo(-right.x);
    expect(left.turn).toBeCloseTo(-right.turn);
    offsets.forEach((_, i) => expect(Object.values(hoverPose(style, i, offsets, lift(1, 0))).map(Math.abs)).toEqual([0, 0, 0, 1, 0]));
  });
  it('leaves the cards below the hovered one alone', () => {
    expect(hoverPose('slide', 4, offsets, lift(1, 1)).x).toBeCloseTo(0);
  });
  it('changes order halfway, unless the card is on its way to the top', () => {
    expect(hoverLayer(28, 0.4, false)).toBe(28);
    expect(hoverLayer(28, 0.6, false)).toBeGreaterThan(30);
    expect(hoverLayer(28, 0.4, true)).toBeGreaterThan(30);
  });
  it('settles in about a second without overshooting', () => {
    let card = LOWERED;
    for (let t = 0; t < 1.6; t += 1 / 60) { card = liftToward(card, true, 1 / 60); expect(card.lift).toBeLessThanOrEqual(1); if (t < 1) expect(card.lift).toBeLessThan(1); }
    expect(card.lift).toBeGreaterThan(0.99);
  });
});
