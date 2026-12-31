import { describe, expect, it } from 'vitest';
import { deckProjects, deckRouteFor, deckUrlFor, filterDeck, resolveDeckLink, stepDeck, type DeckProject } from './deckModel';

const projects = ['first', 'second', 'third', 'fourth', 'fifth'].map(path => ({ path }));
describe('portfolio deck order', () => {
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
  });
  it('follows the chosen 01-10 order, then visual design, keeping Camping and Recipes under Personal', () => {
    expect(deckProjects.slice(0, 10).map(project => project.path)).toEqual([
      '/product-designs/hivey/design-system',
      '/product-designs/hivey/enterprise-partnership',
      '/product-designs/hivey/self-service-onboarding',
      '/ai-projects/half-marathon-case-study',
      '/product-designs/quick-services',
      '/mobile-apps',
      '/product-designs/grammy-museum',
      '/product-designs/camping-app',
      '/product-designs/gourmet-recipes',
      '/product-designs/adhere-plus',
    ]);
    expect(deckProjects.slice(10).every(project => project.category === 'visual')).toBe(true);
    expect(filterDeck(deckProjects, 'personal').map(project => project.path)).toEqual(['/ai-projects/half-marathon-case-study', '/product-designs/camping-app', '/product-designs/gourmet-recipes']);
    expect(filterDeck(deckProjects, 'product').map(project => project.path)).not.toContain('/product-designs/camping-app');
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

describe('deck URLs', () => {
  const paths = ['/product-designs/quick-services', '/mobile-apps'];
  it('maps shareable URLs to what the deck opens', () => {
    expect(deckRouteFor('/', paths)).toEqual({ view: 'deck' });
    expect(deckRouteFor('/product-designs/quick-services/', paths)).toEqual({ view: 'project', path: '/product-designs/quick-services' });
    expect(deckRouteFor('/product-designs/mobile-apps', paths)).toEqual({ view: 'project', path: '/mobile-apps' });
    expect(deckRouteFor('/about', paths)).toEqual({ view: 'about' });
    expect(deckRouteFor('/contact', paths)).toEqual({ view: 'contact' });
  });
  it('leaves other pages to their standalone routes', () => {
    for (const path of ['/work', '/resume', '/product-designs', '/ai-projects/spring-training', '/classic']) expect(deckRouteFor(path, paths)).toBeUndefined();
  });
  it('round-trips each deck state through its URL', () => {
    for (const route of [{ view: 'deck' }, { view: 'project', path: '/mobile-apps' }, { view: 'about' }, { view: 'contact' }] as const) {
      expect(deckRouteFor(deckUrlFor(route), paths)).toEqual(route);
    }
  });
});
