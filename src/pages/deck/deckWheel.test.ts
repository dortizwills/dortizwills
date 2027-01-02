import { describe, expect, it } from 'vitest';
import { advance, cardAt, cardPose, catchTicks, hasLanded, headFor, isResting, nearestTurn, restAt, settleDrag, settlePull, settleScroll, WHEEL, wheelCopies, type DeckMotion } from './deckWheel';

const run = (from: number, target: number, seconds: number, each?: (motion: DeckMotion) => void) => {
  let motion = restAt(from);
  for (let i = 0; i < seconds * 60; i++) { motion = advance(motion, target, 1 / 60); each?.(motion); }
  return motion;
};

describe('wheel position', () => {
  it('names the card at any turn, forwards or backwards', () => {
    expect([0, 16.6, 17, -1, 35].map(position => cardAt(position, 17))).toEqual([0, 0, 0, 16, 1]);
  });
  it('goes the shorter way round', () => {
    expect(nearestTurn(0, 16, 17)).toBe(-1);
    expect(nearestTurn(16, 1, 17)).toBe(18);
    expect(nearestTurn(20, 5, 17)).toBe(22);
  });
});

describe('cards round the wheel', () => {
  it('puts the chosen card upright at the top with its neighbours leaning away on both sides', () => {
    const [left, top, right] = [16, 0, 1].map(slot => cardPose(slot, 0, 17, restAt(0).grown));
    expect(top).toMatchObject({ angle: 0, scale: 1, visible: true });
    expect(left.angle).toBe(-right.angle);
    expect(left.scale).toBeCloseTo(WHEEL.others);
    expect(top.layer).toBeGreaterThan(right.layer);
  });
  it('has no start or end: cards only swap sides out of sight, in small filters too', () => {
    for (const count of [1, 2, 5, 8, 17]) {
      const total = count * wheelCopies(count);
      for (let slot = 0; slot < total; slot++) {
        let last = cardPose(slot, 0, total, []);
        for (let position = 0.05; position < total; position += 0.05) {
          const now = cardPose(slot, position, total, []);
          if (Math.abs(now.angle - last.angle) > 10) expect(now.visible || last.visible).toBe(false);
          last = now;
        }
      }
      const shown = Array.from({ length: total }, (_, slot) => cardPose(slot, 0, total, [])).filter(pose => pose.visible);
      expect(shown.length).toBe(2 * Math.floor(WHEEL.inView) + 1);
    }
  });
});

describe('the main slot', () => {
  it('keeps the next card the size of the rest until it arrives, then grows it, without a jump', () => {
    let last = 0;
    const seen: number[] = [];
    const end = run(0, 1, 3, motion => {
      const size = motion.grown.find(card => card.at === 1)?.size ?? 0;
      if (size > 0.01) seen.push(1 - motion.position);
      expect(Math.abs(size - last)).toBeLessThan(0.06);
      last = size;
    });
    expect(Math.max(...seen)).toBeLessThan(0.12);
    expect(end.grown).toEqual([{ at: 1, size: 1, speed: 0 }].map(card => ({ ...card, size: expect.closeTo(1, 2), speed: expect.closeTo(0, 1) })));
  });
  it('leaves cards small while the wheel runs past them', () => {
    let motion = restAt(0);
    for (let i = 1; i <= 120; i++) { motion = advance(motion, i / 40 + 0.5, 1 / 60); expect(motion.grown.filter(card => card.at === 2 && card.size > 0.2)).toEqual([]); }
  });
});

describe('the bar', () => {
  it('has four tick marks between projects and holds near each one', () => {
    expect([0, 0.2, 0.4, 0.6, 0.8, 1].map(at => catchTicks(at))).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(Math.abs(catchTicks(0.24) - 0.2)).toBeLessThan(0.01);
  });
  it('goes on to the next project after two ticks, either way, and springs back before that', () => {
    expect([settlePull(3, 3.2, 0), settlePull(3, 3.4, 0), settlePull(3, 2.8, 0), settlePull(3, 2.6, 0)]).toEqual([3, 4, 3, 2]);
  });
});

describe('motion', () => {
  it('eases in and out and never overshoots', () => {
    const steps: number[] = [];
    let last = 0;
    const end = run(0, 1, 2, motion => { steps.push(motion.position - last); last = motion.position; expect(motion.position).toBeLessThanOrEqual(1.0001); });
    expect(steps[0]).toBeLessThan(Math.max(...steps) / 2);
    expect(isResting(end, 1)).toBe(true);
  });
  it('spins to a far card without hiding, faster than a near one but with a gentler start and stop, and never overshoots', () => {
    let motion = headFor(restAt(0), 8);
    const speeds: number[] = [];
    for (let i = 0; i < 180; i++) {
      motion = advance(motion, 8, 1 / 60);
      speeds.push(motion.speed);
      expect(motion.shown).toBe(1);
      expect(motion.position).toBeLessThanOrEqual(8.0001);
    }
    const near: number[] = [];
    run(0, 1, 2, step => { near.push(step.speed); });
    expect(Math.max(...speeds)).toBeGreaterThan(3 * Math.max(...near));
    expect(speeds[5] / Math.max(...speeds)).toBeLessThan(near[5] / Math.max(...near) / 2);
    expect(isResting(motion, 8)).toBe(true);
    expect(hasLanded(motion, 8)).toBe(true);
    expect(hasLanded(motion, 8.4)).toBe(false);
  });
  it('takes a new target partway through a spin without a jolt', () => {
    let motion = headFor(restAt(0), 8);
    for (let i = 0; i < 40; i++) motion = advance(motion, 8, 1 / 60);
    const before = motion.speed;
    motion = advance(headFor(motion, 2), 2, 1 / 60);
    expect(Math.abs(motion.speed - before)).toBeLessThan(before / 3);
  });
});

describe('letting go', () => {
  it('moves at least one card for a small scroll, either way', () => {
    expect([settleScroll(0.5, 1), settleScroll(-0.5, -1), settleScroll(2.1, 1)]).toEqual([1, -1, 2]);
  });
  it('carries a flick on, up to a limit', () => {
    expect([settleDrag(1.2, 0), settleDrag(1.2, 6), settleDrag(0, -100)]).toEqual([1, 2, -4]);
  });
});
