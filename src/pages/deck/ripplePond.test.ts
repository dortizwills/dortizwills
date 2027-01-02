import { describe, expect, it } from 'vitest';
import { createRipplePond, encodeSlopes, splash, stepPond } from './ripplePond';

const energy = (values: Float32Array) => values.reduce((sum, value) => sum + Math.abs(value), 0);

describe('ripple pond', () => {
  it('sends a ring outward from the splash', () => {
    const pond = createRipplePond(61, 61);
    splash(pond, 30, 30, 2.5, 1);
    const far = 30 * 61 + 45;
    expect(Math.abs(pond.now[far])).toBeLessThan(1e-6);
    let peak = 0;
    for (let i = 0; i < 50; i++) { stepPond(pond); peak = Math.max(peak, Math.abs(pond.now[far])); }
    expect(peak).toBeGreaterThan(0.005);
  });
  it('fades out and never blows up, even when stirred hard', () => {
    const pond = createRipplePond(60, 40);
    for (let i = 0; i < 200; i++) { splash(pond, 10 + (i % 40), 20, 2.6, 0.4); stepPond(pond); }
    const stirred = energy(pond.now);
    expect(Number.isFinite(stirred)).toBe(true);
    for (let i = 0; i < 900; i++) stepPond(pond);
    expect(energy(pond.now)).toBeLessThan(stirred * 0.01);
  });
  it('encodes a flat surface as neutral and keeps edges safe', () => {
    const pond = createRipplePond(8, 8);
    splash(pond, 0, 0, 3, 1);
    const flat = new Uint8Array(8 * 8 * 4);
    encodeSlopes(createRipplePond(8, 8), flat);
    expect(flat[0]).toBe(128);
    expect(flat[4 * 20 + 1]).toBe(128);
    expect(pond.now[0]).toBe(0);
  });
});
