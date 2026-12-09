import { describe, expect, it } from 'vitest';
import { filterDeck, rotateDeck, type DeckProject } from './deckModel';

const projects = ['first', 'second', 'third', 'fourth', 'fifth'].map(path => ({ path }));
describe('portfolio deck order', () => {
  it('moves the first card to the end when the second is selected', () => {
    expect(rotateDeck(projects, 'second').map(p => p.path)).toEqual(['second', 'third', 'fourth', 'fifth', 'first']);
  });
  it('moves all preceding cards to the end in sequential order', () => {
    expect(rotateDeck(projects, 'third').map(p => p.path)).toEqual(['third', 'fourth', 'fifth', 'first', 'second']);
    expect(projects.map(p => p.path)).toEqual(['first', 'second', 'third', 'fourth', 'fifth']);
  });
  it('keeps canonical order for the default and an unknown selection', () => {
    expect(rotateDeck(projects, 'first')).toEqual(projects);
    expect(rotateDeck(projects, 'missing')).toEqual(projects);
  });
  it('filters each of the three portfolio categories without mixing them', () => {
    const items = ['product', 'visual', 'personal'].map((category, index) => ({ category, path: String(index) })) as DeckProject[];
    expect(filterDeck(items, 'product').map(p => p.path)).toEqual(['0']);
    expect(filterDeck(items, 'visual').map(p => p.path)).toEqual(['1']);
    expect(filterDeck(items, 'personal').map(p => p.path)).toEqual(['2']);
    expect(filterDeck(items, 'all')).toHaveLength(3);
  });
});