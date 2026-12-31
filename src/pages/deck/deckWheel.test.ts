import { describe, expect, it } from 'vitest';
import { advance, cardAt, cardPose, catchTicks, hasLanded, isResting, nearestTurn, restAt, settleDrag, settlePull, settleScroll, spacings, wheelCopies, type DeckMotion } from './deckWheel';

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

describe.each(Object.entries(spacings))('cards round the wheel (%s)', (_, spacing) => {
  it('puts the chosen card upright at the top with its neighbours leaning away on both sides', () => {
    const [left, top, right] = [16, 0, 1].map(slot => cardPose(slot, 0, 17, spacing));
    expect(top).toMatchObject({ angle: 0, scale: 1, visible: true });
    expect(left.angle).toBe(-right.angle);
    expect(left.scale).toBeCloseTo(spacing.others);
    expect(top.layer).toBeGreaterThan(right.layer);
  });
  it('has no start or end: cards only swap sides out of sight, in small filters too', () => {
    for (const count of [1, 2, 5, 8, 17]) {
      const total = count * wheelCopies(count, spacing);
      for (let slot = 0; slot < total; slot++) {
        let last = cardPose(slot, 0, total, spacing);
        for (let position = 0.05; position < total; position += 0.05) {
          const now = cardPose(slot, position, total, spacing);
          if (Math.abs(now.angle - last.angle) > 10) expect(now.visible || last.visible).toBe(false);
          last = now;
        }
      }
      const shown = Array.from({ length: total }, (_, slot) => cardPose(slot, 0, total, spacing)).filter(pose => pose.visible);
      expect(shown.length).toBe(2 * Math.floor(spacing.inView) + 1);
    }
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
    const end = run(0, 1, 2, motion => { steps.push(motion.cards - last); last = motion.cards; expect(motion.cards).toBeLessThanOrEqual(1.0001); });
    expect(steps[0]).toBeLessThan(Math.max(...steps) / 2);
    expect(isResting(end, 1)).toBe(true);
  });
  it('fades across a long jump without leafing through the cards between', () => {
    const seen: number[] = [];
    const end = run(0, 8, 2, motion => { if (motion.shown > 0) seen.push(motion.cards); });
    expect(seen.some(position => position > 0.5 && position < 6.9)).toBe(false);
    expect(isResting(end, 8)).toBe(true);
    expect(hasLanded(end, 8)).toBe(true);
    expect(hasLanded(end, 8.4)).toBe(false);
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
