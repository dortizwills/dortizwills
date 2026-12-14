import { aiProjects, productProjects, visualProjects, type WorkProject } from '@/data/workProjects';

export type DeckCategory = 'product' | 'visual' | 'personal';
export type DeckFilter = DeckCategory | 'all';
export interface DeckProject extends WorkProject { category: DeckCategory }

/** What the expanded window shows. Kept apart from selectedPath so About/Contact never touch the project list. */
export type DeckView = 'deck' | 'project' | 'about' | 'contact';
export type DeckPage = 'about' | 'contact';

/** Product concepts that the deck files under personal projects (the Personal filter). */
const personalConcepts = ['/product-designs/camping-app', '/product-designs/gourmet-recipes'];

/** Danny's chosen order for the product and personal cards, 01 to 10. Visual design follows. */
const deckOrder = [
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
];

const productAndPersonal: DeckProject[] = [
  ...productProjects.map(project => ({ ...project, category: personalConcepts.includes(project.path) ? 'personal' as const : 'product' as const })),
  ...aiProjects.map(project => ({ ...project, category: 'personal' as const })),
];
const orderOf = (path: string) => { const i = deckOrder.indexOf(path); return i < 0 ? deckOrder.length : i; };

/** Deck order: the product and personal cards in deckOrder (any project not listed keeps its data order after them), then visual design. */
export const deckProjects: DeckProject[] = [
  ...productAndPersonal.map((project, index) => ({ project, index }))
    .sort((a, b) => orderOf(a.project.path) - orderOf(b.project.path) || a.index - b.index)
    .map(({ project }) => project),
  ...visualProjects.map(project => ({ ...project, category: 'visual' as const })),
];

export function filterDeck(projects: DeckProject[], filter: DeckFilter): DeckProject[] {
  return filter === 'all' ? projects : projects.filter(project => project.category === filter);
}

/** Rotate the canonical filtered list, never sort or mutate portfolio data. */
export function rotateDeck<T extends { path: string }>(projects: T[], selectedPath: string): T[] {
  const index = projects.findIndex(project => project.path === selectedPath);
  return index < 1 ? [...projects] : [...projects.slice(index), ...projects.slice(0, index)];
}

/**
 * Previous (-1) or next (1) project path in the canonical filtered sequence, wrapping at both ends.
 * An unknown current path starts from the first project; an empty list gives undefined.
 */
export function stepDeck<T extends { path: string }>(projects: T[], currentPath: string, delta: 1 | -1): string | undefined {
  if (projects.length === 0) return undefined;
  const index = projects.findIndex(project => project.path === currentPath);
  if (index < 0) return projects[0].path;
  return projects[(index + delta + projects.length) % projects.length].path;
}

/** Old standalone URLs that redirect to a current case study. */
const linkAliases: Record<string, string> = {
  '/product-designs/hivey/vendor-insurance': '/product-designs/hivey/enterprise-partnership',
  '/product-designs/hivey/enterprise-checkout': '/product-designs/hivey/enterprise-partnership',
  '/product-designs/mobile-apps': '/mobile-apps',
};

/** Listing pages map back to the deck with the matching filter. */
const listingFilters: Record<string, DeckFilter> = {
  '/': 'all', '/work': 'all', '/product-designs': 'product', '/graphic-designs': 'visual',
};

export type DeckLinkIntent =
  | { kind: 'project'; path: string }
  | { kind: 'page'; page: DeckPage }
  | { kind: 'deck'; filter: DeckFilter }
  | { kind: 'leave' };

/** Decide how an internal link clicked inside the expanded window is handled without leaving /deck. */
export function resolveDeckLink(pathname: string, projectPaths: string[]): DeckLinkIntent {
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const path = linkAliases[trimmed] ?? trimmed;
  if (projectPaths.includes(path)) return { kind: 'project', path };
  if (path === '/about' || path === '/contact') return { kind: 'page', page: path === '/about' ? 'about' : 'contact' };
  const filter = listingFilters[path];
  return filter ? { kind: 'deck', filter } : { kind: 'leave' };
}

export interface CardPosition {
  /** Slot in the angled stack: 0 is the front. */
  index: number;
  /** Vertical travel: off the top of the screen, off the bottom, or none. */
  shift: 'none' | 'top' | 'bottom';
  /** Transition delay in ms. */
  delay: number;
  /** Transition duration in ms (0 skips the transition: used to place cards before they animate, or to park them unseen). */
  duration: number;
}
export type CardPositions = Record<string, CardPosition>;

export interface DeckTiming {
  /** Quick first phase: the cards that make way drop off the bottom or recede. */
  out: number;
  /** Up the list: when the bundle dropping in from the top starts, after the current cards begin to recede. */
  lead: number;
  /** Duration of each card animating in. */
  move: number;
  /** Down the list: delay before the remaining cards follow the new front card. */
  gap: number;
  /** Delay between each remaining card as it settles in behind. */
  stagger: number;
}
/** Highlight (instant), quickly move the cards out of the way, then animate the new cards in. */
export const DECK_TIMING: DeckTiming = { out: 420, lead: 160, move: 650, gap: 60, stagger: 45 };

export interface DeckMovePlan {
  /** Positions to render now. */
  start: CardPositions;
  /** Positions to render on the next frame, after `start` has painted (cards that drop in from the top). */
  next?: CardPositions;
  /** Positions to apply once the move is over (cards parked unseen at the back of the stack). */
  settle?: CardPositions;
  /** When the whole move has finished, in ms. */
  duration: number;
}

const at = (index: number, duration: number, delay = 0, shift: CardPosition['shift'] = 'none'): CardPosition => ({ index, shift, delay, duration });
export const restingPositions = (order: string[]): CardPositions => Object.fromEntries(order.map((path, index) => [path, at(index, 0)]));

/**
 * Plan the move between two cyclic orders of the same projects. Each move is planned from wherever the cards are,
 * so a new hover can start a new move at once, even before the last one has finished.
 *
 * Down the list (direction 1): the old front card and any skipped cards slide straight down off the screen while,
 * with no pause, the chosen card moves to the front and the rest follow behind it. The dropped cards are parked,
 * out of sight, at the back of the stack afterwards.
 *
 * Up the list (direction -1): the current cards quickly recede, then the earlier cards drop in from the top as one
 * bundle.
 *
 * A changed project set (a filter change) snaps into place.
 */
export function planDeckMove(previous: string[], next: string[], direction: 1 | -1, timing: DeckTiming = DECK_TIMING): DeckMovePlan {
  const sameSet = previous.length === next.length && next.every(path => previous.includes(path));
  if (!sameSet || next.length === 0) return { start: restingPositions(next), duration: 0 };
  const n = next.length;
  const shiftBy = (previous.indexOf(next[0]) + n) % n;
  if (shiftBy === 0) return { start: Object.fromEntries(next.map((path, index) => [path, at(index, timing.move)])), duration: timing.move };

  if (direction === 1) {
    const start: CardPositions = {};
    const settle: CardPositions = {};
    previous.slice(0, shiftBy).forEach((path, index) => {
      start[path] = at(index, timing.out, 0, 'bottom');
      settle[path] = at(next.indexOf(path), 0);
    });
    const followers = Math.min(n - shiftBy - 1, 5);
    next.slice(0, n - shiftBy).forEach((path, index) => {
      start[path] = at(index, timing.move, index === 0 ? 0 : timing.gap + (Math.min(index, 6) - 1) * timing.stagger);
    });
    const duration = Math.max(timing.out, (followers ? timing.gap + (followers - 1) * timing.stagger : 0) + timing.move);
    return { start, settle, duration };
  }

  const entering = n - shiftBy;
  const start: CardPositions = {};
  const nextFrame: CardPositions = {};
  next.forEach((path, index) => {
    if (index < entering) {
      start[path] = at(index, 0, 0, 'top');
      nextFrame[path] = at(index, timing.move, timing.lead);
    } else {
      start[path] = at(index, timing.out);
    }
  });
  return { start, next: nextFrame, duration: Math.max(timing.out, timing.lead + timing.move) };
}

/** What a deck URL opens: the deck itself, a project's case study, or the About/Contact page, each in the deck window. */
export type DeckRoute = { view: 'deck' } | { view: 'project'; path: string } | { view: DeckPage };

/**
 * The deck state a URL stands for, so a link to a case study (shared on LinkedIn, say) opens the deck with it in the window.
 * Undefined for URLs the deck does not own, which keep their standalone pages.
 */
export function deckRouteFor(pathname: string, projectPaths: string[]): DeckRoute | undefined {
  const trimmed = pathname.replace(/\/+$/, '');
  if (trimmed === '') return { view: 'deck' };
  const intent = resolveDeckLink(trimmed, projectPaths);
  if (intent.kind === 'project') return { view: 'project', path: intent.path };
  if (intent.kind === 'page') return { view: intent.page };
  return undefined;
}

/** The shareable URL for what the deck shows: / for the deck, the case-study path, or /about and /contact. */
export function deckUrlFor(route: DeckRoute): string {
  if (route.view === 'deck') return '/';
  if (route.view === 'project') return route.path;
  return `/${route.view}`;
}
