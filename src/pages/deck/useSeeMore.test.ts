import { describe, expect, it } from 'vitest';
import { seeMoreTop } from './useSeeMore';

const middles = Array.from({ length: 14 }, (_, i) => i * 60 + 30);
describe('See more', () => {
  it('goes about two and a half projects down and leaves one cut in half at the bottom', () => {
    const top = seeMoreTop(middles, 0, 360, 840);
    expect(top).toBeGreaterThanOrEqual(120);
    expect(top).toBeLessThanOrEqual(180);
    expect((top + 360) % 60).toBe(30);
  });
  it('stops at the end of the list', () => {
    expect(seeMoreTop(middles, 420, 360, 840)).toBe(480);
  });
});
