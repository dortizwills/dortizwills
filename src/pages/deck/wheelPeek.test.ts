import { describe, expect, it } from 'vitest';
import { cardPose, WHEEL } from './deckWheel';
import { AT_REST, handOver, isSettled, peekToward, peekWheel, type Peek } from './wheelPeek';

const total = 17;
const position = 34;
const grown = [{ at: position, size: 1, speed: 0 }];
const offsets = Array.from({ length: total }, (_, slot) => cardPose(slot, position, total, grown).offset);
const slotAt = (place: number) => offsets.indexOf(place);
const lifted = (place: number, lift: number) => offsets.map((offset): Peek => (offset === place ? { ...AT_REST, lift } : AT_REST));
function shown(place: number, peeks: Peek[]) {
  const view = peekWheel(position, grown, offsets, peeks);
  const pose = cardPose(slotAt(place), view.position, total, view.grown);
  return { ...pose, angle: pose.angle + view.part(place) };
}

/** Corners of a card on screen, in card widths from the middle of the main slot. */
function corners(place: number, peeks: Peek[]) {
  const { angle, scale } = shown(place, peeks);
  const a = angle * Math.PI / 180;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
    const [p, q] = [x * scale / 2, y * scale * 0.68 / 2 - WHEEL.radius];
    return [p * Math.cos(a) - q * Math.sin(a), p * Math.sin(a) + q * Math.cos(a)];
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

describe('wheel peek', () => {
  it('changes nothing until a card is hovered', () => {
    const view = peekWheel(position, grown, offsets, offsets.map(() => AT_REST));
    expect(view).toMatchObject({ position, grown });
    expect(view.part(1)).toBeCloseTo(0);
  });
  it.each([1, -1, 2, -2])('rolls the card at %i into the main slot at full size, exactly where a click would put it', place => {
    const peeks = lifted(place, 1);
    expect(shown(place, peeks).angle).toBeCloseTo(0);
    expect(shown(place, peeks).scale).toBeCloseTo(1);
    const target = position + place;
    offsets.forEach((offset, slot) => {
      const there = cardPose(slot, target, total, [{ at: target, size: 1, speed: 0 }]);
      const here = shown(offset, peeks);
      if (there.visible) { expect(here.angle).toBeCloseTo(there.angle); expect(here.scale).toBeCloseTo(there.scale); }
    });
  });
  it.each([1, -1])('keeps the card at %i clear of the top card as they pass', place => {
    expect(overlap(corners(place, lifted(place, 0.5)), corners(0, lifted(place, 0.5)))).toBeLessThan(0.02);
  });
  it('hands over to the wheel without moving a card', () => {
    const peeks = lifted(1, 0.7);
    const view = peekWheel(position, grown, offsets, peeks);
    const after = offsets.map((_, slot) => cardPose(slot, view.position, total, view.grown).offset);
    const next = peekWheel(view.position, view.grown, after, peeks.map(handOver));
    for (const place of [-1, 0, 1, 2]) {
      const slot = slotAt(place);
      const pose = cardPose(slot, next.position, total, next.grown);
      expect(pose.angle + next.part(after[slot])).toBeCloseTo(shown(place, peeks).angle);
      expect(pose.scale).toBeCloseTo(shown(place, peeks).scale);
    }
  });
  it('rolls there and back without overshooting, in about a second', () => {
    for (const dt of [1 / 120, 1 / 60, 1 / 20]) {
      let peek = AT_REST;
      for (let t = 0; t < 1.2; t += dt) { peek = peekToward(peek, true, dt); expect(peek.lift).toBeLessThanOrEqual(1); }
      expect(peek.lift).toBeGreaterThan(0.95);
      for (let t = 0; t < 4; t += dt) peek = peekToward(peek, false, dt);
      expect(isSettled(peek, false)).toBe(true);
    }
  });
});
