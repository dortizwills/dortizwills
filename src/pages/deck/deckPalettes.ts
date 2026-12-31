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
  // Jewel Box: deep fills of near-equal brightness, white text. Each version leads with a different stone.
  palette('jewel', 'Jewel Box', PAPER, '#7C3AED', '#0A7D62', '#CF1F5B', '#1D63D8'),
  palette('sapphire', 'Sapphire Night', PAPER, '#2B5FE3', '#B0368F', '#0B7A84', '#8A4BE0'),
  palette('ruby', 'Ruby Velvet', PAPER, '#CC2448', '#7544D6', '#A35600', '#146FA3'),
  palette('emerald', 'Emerald Room', PAPER, '#0B7D4F', '#2E62D9', '#B83280', '#8A6200'),
  palette('stained-glass', 'Stained Glass', PAPER, '#B5480F', '#0C7A7A', '#8B3FD1', '#C2255C'),
  // Playroom: bright toy colours, near-black text. Each version leads with a different toy.
  palette('playroom', 'Playroom', INK, '#FF7A66', '#74A9FF', '#FFD43B', '#F6F0E2'),
  palette('blocks', 'Building Blocks', INK, '#6FA5FF', '#FFD43B', '#FF7F70', '#6FDDA0'),
  palette('crayon', 'Crayon Box', INK, '#FFCE3A', '#FF85A8', '#5FC9F8', '#8FE388'),
  palette('finger-paint', 'Finger Paint', INK, '#5FDDA8', '#FF9A5C', '#B79CFF', '#FFE066'),
  palette('recess', 'Recess', INK, '#FF8FB8', '#5ED3E8', '#FFC247', '#C4E86B'),
];
export const DEFAULT_PALETTE = deckPalettes[0];

/** `?palette=playroom` previews a palette; anything unknown falls back to the default. */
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
