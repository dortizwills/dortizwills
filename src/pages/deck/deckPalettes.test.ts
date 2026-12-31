import { describe, expect, it } from 'vitest';
import { contrastRatio, deckPalette, paletteVars } from './deckPalettes';

describe('deck palette', () => {
  it('measures contrast the WCAG way', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });
  for (const [slot, { fill, ink }] of Object.entries(deckPalette.swatches)) {
    it(`${slot}: text on the bar is at least 4.5:1, and the bar at least 3:1 on black`, () => {
      expect(contrastRatio(fill, ink)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(fill, '#000000')).toBeGreaterThanOrEqual(3);
    });
  }
  it('gives deck.css a fill and an ink for every kind of card', () => {
    expect(Object.keys(paletteVars(deckPalette))).toHaveLength(8);
  });
});
