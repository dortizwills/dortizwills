import { describe, expect, it } from 'vitest';
import { contrastRatio, deckPalette, paletteVars, toRgb } from './deckPalettes';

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

  // Pages are glass (deck-pages.css). DeckBackdrop caps its luminance at .06; this is a grey just brighter than that, under the
  // glass, its highlight and the lightest panels a page stacks up, so nothing on screen gives text less contrast.
  const over = (top: string, alpha: number, under: string) => `#${toRgb(top).map((value, i) => Math.round((value * alpha + toRgb(under)[i] * (1 - alpha)) * 255).toString(16).padStart(2, '0')).join('')}`;
  const panel = over('#ffffff', 0.07, over('#ffffff', 0.06, over('#0b0c0e', 0.8, '#464646')));
  const stacked = over('#ffffff', 0.07, over('#ffffff', 0.04, panel));
  it('page text reads on glass over the brightest the background gets', () => {
    expect(contrastRatio('#ffffff', panel)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio('#d3d6dc', stacked)).toBeGreaterThanOrEqual(4.5);
  });
  for (const [slot, { fill }] of Object.entries(deckPalette.swatches)) {
    it(`${slot}: links and labels in its light tint read on glass`, () => {
      expect(contrastRatio(over(fill, 0.38, '#ffffff'), panel)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
