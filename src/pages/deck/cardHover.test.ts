import { describe, expect, it } from 'vitest';
import { HOVER, hoverLayer, hoverPose, isRaised, liftToward, LOWERED, raised, type HoverStyle, type Lifted } from './cardHover';
import { cardPose, WHEEL } from './deckWheel';

const styles = Object.keys(HOVER) as HoverStyle[];
const over = styles.filter(style => HOVER[style].over);
const RATIO = 0.68;
const PERSPECTIVE = 1.15;
const top = [{ at: 0, size: 1, speed: 0 }];
const rad = (degrees: number) => degrees * Math.PI / 180;
const spin = (x: number, y: number, by: number): [number, number] => [x * Math.cos(rad(by)) - y * Math.sin(rad(by)), x * Math.sin(rad(by)) + y * Math.cos(rad(by))];
const offsets = [-2, -1, 0, 1, 2];
const lifting = (at: number, value: Lifted) => offsets.map(offset => (offset === at ? value : LOWERED));

/** Corners of card `i` on screen, in card widths from the middle of the top card. */
function corners(style: HoverStyle, i: number, cards: Lifted[]) {
  const { angle, scale } = cardPose(offsets[i], 0, 17, top);
  const pose = hoverPose(style, i, offsets, cards);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
    const [a, b] = [x * scale * pose.wide / 2, y * scale * pose.tall * RATIO / 2];
    const depth = PERSPECTIVE / (PERSPECTIVE - pose.z + a * Math.sin(rad(pose.tipY)) - b * Math.sin(rad(pose.tipX)));
    const [c, d] = spin(a * Math.cos(rad(pose.tipY)) * depth, b * Math.cos(rad(pose.tipX)) * depth, pose.turn);
    const [e, f] = spin(c * pose.scale + pose.x, d * pose.scale + pose.y * RATIO - WHEEL.radius, angle);
    return [e, f + WHEEL.radius];
  });
}
/** How deep two cards overlap, in card widths: 0 or less when they are clear of each other. */
function overlap(a: number[][], b: number[][]) {
  const axes = [a, b].flatMap(box => box.map((from, i) => { const to = box[(i + 1) % 4]; const [x, y] = [to[0] - from[0], to[1] - from[1]]; const l = Math.hypot(x, y); return [-y / l, x / l]; }));
  return Math.min(...axes.map(([x, y]) => {
    const span = (box: number[][]) => { const at = box.map(corner => corner[0] * x + corner[1] * y); return [Math.min(...at), Math.max(...at)]; };
    const [p, q] = [span(a), span(b)];
    return Math.min(p[1], q[1]) - Math.max(p[0], q[0]);
  }));
}

describe('card hover', () => {
  it.each(over)('%s: the cards are clear of each other when the hovered one goes over', style => {
    for (const at of [-2, -1, 1, 2]) {
      const halfway = lifting(at, { ...LOWERED, lift: 0.5 });
      expect(overlap(corners(style, offsets.indexOf(at), halfway), corners(style, offsets.indexOf(at - Math.sign(at)), halfway))).toBeLessThan(0.01);
    }
  });
  it.each(styles.filter(style => !HOVER[style].over))('%s: the hovered card stays under and only repel holds it clear of the one above', style => {
    for (const at of [-1, 1]) {
      expect(hoverLayer(style, 28, 1, true)).toBe(28);
      const up = lifting(at, raised(true));
      const depth = overlap(corners(style, offsets.indexOf(at), up), corners(style, 2, up));
      if (style === 'repel') expect(depth).toBeLessThan(0);
      else expect(depth).toBeGreaterThan(0);
    }
  });
  it('presses the edges the right way: the hovered card back, the one above forward', () => {
    const up = lifting(1, raised(true));
    // A negative tip brings the right edge forward and sends the left edge back.
    expect(hoverPose('press', 3, offsets, up).tipY).toBeLessThan(0);
    expect(hoverPose('press', 2, offsets, up).tipY).toBeLessThan(0);
  });
  it.each(styles)('%s: mirrors left and right, leaves the cards below alone and everything in place at rest', style => {
    const [right, left] = [hoverPose(style, 2, offsets, lifting(1, raised(true))), hoverPose(style, 2, offsets, lifting(-1, raised(true)))];
    expect(left.x).toBeCloseTo(-right.x);
    expect(left.tipY).toBeCloseTo(-right.tipY);
    expect(left.scale).toBeCloseTo(right.scale);
    const rest = hoverPose(style, 0, offsets, lifting(1, LOWERED));
    expect(hoverPose(style, 4, offsets, lifting(1, raised(true)))).toEqual(rest);
    expect(rest).toMatchObject({ x: 0, y: 0, z: 0, tipX: 0, tipY: 0, scale: 1, dim: 0 });
  });
  it.each(styles)('%s: settles both ways, whatever the frame rate', style => {
    for (const dt of [1 / 120, 1 / 60, 1 / 20]) {
      let card = LOWERED;
      for (let t = 0; t < 4; t += dt) card = liftToward(style, card, true, dt);
      expect(isRaised(card, true)).toBe(true);
      for (let t = 0; t < 4; t += dt) card = liftToward(style, card, false, dt);
      expect(isRaised(card, false)).toBe(true);
    }
  });
});
