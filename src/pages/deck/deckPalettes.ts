import type { DeckCategory } from './deckModel';

/** One colour and the text colour that sits on it. */
export interface PaletteSwatch { fill: string; ink: string }
export type PaletteSlot = DeckCategory | 'page';
export interface DeckPalette {
  id: string;
  name: string;
  /** Card bars, card captions and nav numbers all use these, so they always match. The background light is mixed from the same four. */
  swatches: Record<PaletteSlot, PaletteSwatch>;
}

const INK = '#101014';
const PAPER = '#FFFFFF';
const palette = (id: string, name: string, ink: string, product: string, personal: string, visual: string, page: string): DeckPalette => ({
  id, name,
  swatches: { product: { fill: product, ink }, personal: { fill: personal, ink }, visual: { fill: visual, ink }, page: { fill: page, ink } },
});

/** Every pair is checked against WCAG in deckPalettes.test.ts. */
export const deckPalettes: DeckPalette[] = [
  palette('candy', 'Candy Shop', INK, '#FF85BC', '#FFD84D', '#5CD6FF', '#CBB0FF'),
  palette('citrus', 'Citrus Pop', INK, '#FF9A4D', '#C8F04A', '#FF9FC6', '#FFE766'),
  palette('arcade', 'Arcade', INK, '#AE98FF', '#45F0B4', '#FF7DD4', '#6CCBFF'),
  palette('playroom', 'Playroom', INK, '#FF7F70', '#7DB2FF', '#FFD94F', '#F4EEE0'),
  palette('reef', 'Reef', INK, '#38E0C6', '#FF9384', '#FFDCA6', '#8DBEFF'),
  palette('jewel', 'Jewel Box', PAPER, '#7A35D9', '#0B7A5C', '#C2185B', '#1F5FCC'),
];
export const DEFAULT_PALETTE = deckPalettes[0];

/** `?palette=reef` previews a palette; anything unknown falls back to the default. */
export function paletteFromSearch(search: string): DeckPalette {
  const id = new URLSearchParams(search).get('palette');
  return deckPalettes.find(item => item.id === id) ?? DEFAULT_PALETTE;
}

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
