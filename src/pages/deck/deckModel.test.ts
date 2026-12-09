import { describe, expect, it } from 'vitest';
import { deckProjects, filterDeck, resolveDeckLink, rotateDeck, stepDeck, type DeckProject } from './deckModel';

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

describe('previous / next through the filtered sequence', () => {
  it('steps forward and backward from the middle', () => {
    expect(stepDeck(projects, 'third', 1)).toBe('fourth');
    expect(stepDeck(projects, 'third', -1)).toBe('second');
  });
  it('wraps from the last project to the first', () => {
    expect(stepDeck(projects, 'fifth', 1)).toBe('first');
  });
  it('wraps from the first project to the last', () => {
    expect(stepDeck(projects, 'first', -1)).toBe('fifth');
  });
  it('uses the filtered list, not the full portfolio', () => {
    const visual = filterDeck(deckProjects, 'visual');
    const last = visual[visual.length - 1];
    expect(stepDeck(visual, last.path, 1)).toBe(visual[0].path);
    expect(stepDeck(visual, visual[0].path, -1)).toBe(last.path);
    expect(stepDeck(filterDeck(deckProjects, 'personal'), filterDeck(deckProjects, 'personal')[0].path, 1)).toBe(filterDeck(deckProjects, 'personal')[0].path);
  });
  it('handles an unknown current path and an empty list', () => {
    expect(stepDeck(projects, 'missing', 1)).toBe('first');
    expect(stepDeck([], 'first', 1)).toBeUndefined();
  });
});

describe('links clicked inside the expanded window', () => {
  const paths = ['/product-designs/hivey/enterprise-partnership', '/mobile-apps'];
  it('opens deck projects in place, including old redirected URLs and trailing slashes', () => {
    expect(resolveDeckLink('/mobile-apps/', paths)).toEqual({ kind: 'project', path: '/mobile-apps' });
    expect(resolveDeckLink('/product-designs/mobile-apps', paths)).toEqual({ kind: 'project', path: '/mobile-apps' });
    expect(resolveDeckLink('/product-designs/hivey/vendor-insurance', paths)).toEqual({ kind: 'project', path: '/product-designs/hivey/enterprise-partnership' });
  });
  it('opens About and Contact in the window', () => {
    expect(resolveDeckLink('/about', paths)).toEqual({ kind: 'page', page: 'about' });
    expect(resolveDeckLink('/contact/', paths)).toEqual({ kind: 'page', page: 'contact' });
  });
  it('returns listing pages to the deck with the matching filter', () => {
    expect(resolveDeckLink('/product-designs', paths)).toEqual({ kind: 'deck', filter: 'product' });
    expect(resolveDeckLink('/graphic-designs', paths)).toEqual({ kind: 'deck', filter: 'visual' });
    expect(resolveDeckLink('/work', paths)).toEqual({ kind: 'deck', filter: 'all' });
  });
  it('leaves other routes to normal navigation', () => {
    expect(resolveDeckLink('/resume', paths)).toEqual({ kind: 'leave' });
    expect(resolveDeckLink('/ai-projects/half-marathon-pr', paths)).toEqual({ kind: 'leave' });
  });
});
