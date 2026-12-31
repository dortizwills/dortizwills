import { describe, expect, it } from 'vitest';
import { bezier, fanAngle, fanClip, fitInto, mixRect } from './deckMotion';

describe('easing', () => {
  it('matches CSS cubic-bezier at its ends and middle, and never goes backwards', () => {
    const ease = bezier(0.6, 0, 0.16, 1);
    expect([ease(0), ease(1)]).toEqual([0, 1]);
    expect(bezier(0.42, 0, 0.58, 1)(0.5)).toBeCloseTo(0.5, 4);
    for (let t = 0.02; t <= 1; t += 0.02) expect(ease(t)).toBeGreaterThanOrEqual(ease(t - 0.02));
  });
});

describe('the fan', () => {
  it('starts as one stack and ends with every card in its place', () => {
    for (const angle of [-90, -30, 0, 30, 90]) {
      expect(fanAngle(angle, 0)).toBeCloseTo(0);
      expect(fanAngle(angle, 1)).toBe(angle);
    }
  });
  it('settles the inner cards before the outer ones and keeps both sides even', () => {
    expect(fanAngle(30, 0.7) / 30).toBeGreaterThan(fanAngle(90, 0.7) / 90);
    expect(fanAngle(-60, 0.4)).toBeCloseTo(-fanAngle(60, 0.4));
  });
});

describe('the fan-shaped reveal', () => {
  const points = (open: number, w: number, h: number) => [...fanClip(open, w, h).matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g)].map(m => [Number(m[1]), Number(m[2])]);
  const inside = (polygon: number[][], x: number, y: number) => polygon.reduce((hit, [ax, ay], i) => {
    const [bx, by] = polygon[(i + 1) % polygon.length];
    return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !hit : hit;
  }, false);
  it('is shut at 0 and shows every corner at 1, on wide and tall pages', () => {
    for (const [w, h] of [[1400, 750], [380, 700]]) {
      expect(new Set(points(0, w, h).slice(1).map(String)).size).toBe(1);
      for (const [x, y] of [[1, 1], [w - 1, 1], [1, h - 1], [w - 1, h - 1]]) expect(inside(points(1, w, h), x, y)).toBe(true);
    }
  });
});

describe('a page shrinking into its card', () => {
  it('keeps its proportions and is cropped to the shape it moves through', () => {
    const page = { x: 0, y: 0, w: 1400, h: 1200 };
    const card = { x: 400, y: 100, w: 700, h: 476 };
    expect(fitInto(page, 1400, 1200)).toEqual({ scale: 1, right: 0, bottom: 0 });
    expect(fitInto(card, 1400, 1200)).toEqual({ scale: 0.5, right: 0, bottom: 248 });
    const tall = fitInto({ ...card, h: 700 }, 1400, 1000);
    expect([tall.scale, tall.right, tall.bottom].map(value => Math.abs(Math.round(value * 10) / 10))).toEqual([0.7, 400, 0]);
    expect(mixRect(card, page, 0.5)).toEqual({ x: 200, y: 50, w: 1050, h: 838 });
  });
});
