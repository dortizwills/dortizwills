import { describe, expect, it } from 'vitest';
import { contrastRatio, deckPalettes, DEFAULT_PALETTE, paletteFromSearch, paletteVars } from './deckPalettes';

describe('deck palettes', () => {
  it('measures contrast the WCAG way', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });
  it('offers at least six palettes with unique ids', () => {
    expect(deckPalettes.length).toBeGreaterThanOrEqual(6);
    expect(new Set(deckPalettes.map(item => item.id)).size).toBe(deckPalettes.length);
  });
  for (const { name, swatches } of deckPalettes) {
    for (const [slot, { fill, ink }] of Object.entries(swatches)) {
      it(`${name} ${slot}: text on the bar is at least 4.5:1, and the bar at least 3:1 on black`, () => {
        expect(contrastRatio(fill, ink)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(fill, '#000000')).toBeGreaterThanOrEqual(3);
      });
    }
  }
  it('reads the palette from the URL and falls back to the default', () => {
    expect(paletteFromSearch('?palette=playroom').id).toBe('playroom');
    expect(paletteFromSearch('?palette=nope')).toBe(DEFAULT_PALETTE);
    expect(paletteFromSearch('')).toBe(DEFAULT_PALETTE);
  });
  it('gives deck.css a fill and an ink for every kind of card', () => {
    expect(Object.keys(paletteVars(DEFAULT_PALETTE))).toHaveLength(8);
  });
});
