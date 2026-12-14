import { describe, expect, it } from 'vitest';
import { deckProjects, deckRouteFor, deckUrlFor, filterDeck, planDeckMove, resolveDeckLink, rotateDeck, stepDeck, type DeckProject } from './deckModel';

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

describe('bundled card moves', () => {
  const order = (selected: string) => rotateDeck(projects, selected).map(p => p.path);
  const timing = { out: 300, lead: 100, move: 600, gap: 50, stagger: 10 };
  it('quickly drops the front and skipped cards off the bottom when jumping down the list', () => {
    const plan = planDeckMove(order('first'), order('fourth'), 1, timing);
    expect(['first', 'second', 'third'].map(path => plan.start[path])).toEqual([
      { index: 0, shift: 'bottom', delay: 0, duration: 300 },
      { index: 1, shift: 'bottom', delay: 0, duration: 300 },
      { index: 2, shift: 'bottom', delay: 0, duration: 300 },
    ]);
    expect(plan.start.fourth).toEqual({ index: 0, shift: 'none', delay: 0, duration: 600 });
    expect(plan.start.fifth).toEqual({ index: 1, shift: 'none', delay: 50, duration: 600 });
    expect(plan.settle).toEqual({
      first: { index: 2, shift: 'none', delay: 0, duration: 0 },
      second: { index: 3, shift: 'none', delay: 0, duration: 0 },
      third: { index: 4, shift: 'none', delay: 0, duration: 0 },
    });
  });
  it('moves the new front in at once, then the rest behind it one after another', () => {
    const plan = planDeckMove(order('first'), order('second'), 1, timing);
    expect(plan.start.first.shift).toBe('bottom');
    expect(['second', 'third', 'fourth', 'fifth'].map(path => plan.start[path].delay)).toEqual([0, 50, 60, 70]);
    expect(plan.duration).toBe(50 + 2 * 10 + 600);
  });
  it('quickly recedes the current cards and drops earlier cards in from the top as one bundle', () => {
    const plan = planDeckMove(order('fourth'), order('second'), -1, timing);
    expect(plan.start.second).toEqual({ index: 0, shift: 'top', delay: 0, duration: 0 });
    expect(plan.start.third).toEqual({ index: 1, shift: 'top', delay: 0, duration: 0 });
    expect(plan.start.fourth).toEqual({ index: 2, shift: 'none', delay: 0, duration: 300 });
    expect(plan.next).toEqual({
      second: { index: 0, shift: 'none', delay: 100, duration: 600 },
      third: { index: 1, shift: 'none', delay: 100, duration: 600 },
    });
    expect(plan.duration).toBe(700);
  });
  it('wraps the same way from the last project to the first', () => {
    const plan = planDeckMove(order('fifth'), order('first'), 1, timing);
    expect(plan.start.fifth.shift).toBe('bottom');
    expect(plan.start.first.index).toBe(0);
  });
  it('snaps when the filtered set changes', () => {
    const plan = planDeckMove(['a', 'b', 'c'], ['b', 'c'], 1, timing);
    expect(plan.start).toEqual({ b: { index: 0, shift: 'none', delay: 0, duration: 0 }, c: { index: 1, shift: 'none', delay: 0, duration: 0 } });
    expect(plan.duration).toBe(0);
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
