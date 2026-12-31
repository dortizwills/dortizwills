import type { DeckCategory } from './deckModel';

/** One colour and the text colour that sits on it. */
export interface PaletteSwatch { fill: string; ink: string }
export type PaletteSlot = DeckCategory | 'page';
export interface DeckPalette {
  /** Card bars, card captions and nav numbers all use these, so they always match. The background light is mixed from the same four. */
  swatches: Record<PaletteSlot, PaletteSwatch>;
}

const PAPER = '#FFFFFF';

/** Danny's pick: deep purple, blue and magenta with white text. Every pair is checked against WCAG in deckPalettes.test.ts. */
export const deckPalette: DeckPalette = {
  swatches: {
    product: { fill: '#8B3FD1', ink: PAPER },
    personal: { fill: '#2E62D9', ink: PAPER },
    visual: { fill: '#B83280', ink: PAPER },
    page: { fill: '#8A6200', ink: PAPER },
  },
};

/** The palette as the CSS variables deck.css reads. */
export function paletteVars({ swatches }: DeckPalette): Record<string, string> {
  return Object.fromEntries(Object.entries(swatches).flatMap(([slot, { fill, ink }]) => [[`--deck-${slot}`, fill], [`--deck-${slot}-ink`, ink]]));
}

const channels = (hex: string) => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255);
export const toRgb = (hex: string) => channels(hex) as [number, number, number];

/** WCAG 2.2 contrast ratio between two #RRGGBB colours. */
export function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = channels(hex).map(value => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}
