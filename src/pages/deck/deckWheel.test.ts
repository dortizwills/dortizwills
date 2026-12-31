import { describe, expect, it } from 'vitest';
import { advance, cardAt, cardPose, isResting, nearestTurn, restAt, settleDrag, settleScroll, slotAtPoint, stepDegrees, wheelSlot, type DeckMotion } from './deckWheel';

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

describe('card poses', () => {
  it('stacks the cards behind the front one and hides the rest', () => {
    expect([0, 1, 4].map(index => cardPose(index, 0, 17))).toEqual([{ slot: 0, opacity: 1 }, { slot: 1, opacity: 1 }, { slot: 4, opacity: 1 }]);
    expect(cardPose(5, 0, 17).opacity).toBe(0);
  });
  it('never sends a card more than one step past the front, at any position', () => {
    for (let position = -20; position < 20; position += 0.13) for (let index = 0; index < 17; index++) {
      expect(cardPose(index, position, 17).slot).toBeGreaterThanOrEqual(-1);
    }
  });
  it('is out of sight at the moment it swaps from the front to the back, in small filters too', () => {
    for (const count of [2, 3, 5, 6, 17]) {
      expect(cardPose(0, 0.999, count).opacity).toBeCloseTo(0, 2);
      expect(cardPose(0, 1.001, count).opacity).toBeCloseTo(0, 2);
    }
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
  });
});

describe('letting go', () => {
  it('moves at least one card for a small scroll, either way', () => {
    expect([settleScroll(0.5, 1), settleScroll(-0.5, -1), settleScroll(2.1, 1)]).toEqual([1, -1, 2]);
  });
  it('carries a flick on, up to a limit', () => {
    expect([settleDrag(1.2, 0), settleDrag(1.2, 6), settleDrag(0, -100)]).toEqual([1, 2, -4]);
  });
  it('finds the slot under a point', () => {
    expect(slotAtPoint(wheelSlot(3, 14).x, 14)).toBeCloseTo(3);
  });
  it('keeps numbers apart on a narrow wheel', () => {
    expect(stepDegrees(300)).toBe(14);
    expect(wheelSlot(1, stepDegrees(130)).x * 130).toBeCloseTo(54);
  });
});
