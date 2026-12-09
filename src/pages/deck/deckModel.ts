import { aiProjects, productProjects, visualProjects, type WorkProject } from '@/data/workProjects';

export type DeckCategory = 'product' | 'visual' | 'personal';
export type DeckFilter = DeckCategory | 'all';
export interface DeckProject extends WorkProject { category: DeckCategory }

/** What the expanded window shows. Kept apart from selectedPath so About/Contact never touch the project list. */
export type DeckView = 'deck' | 'project' | 'about' | 'contact';
export type DeckPage = 'about' | 'contact';

export const deckProjects: DeckProject[] = [
  ...productProjects.map(project => ({ ...project, category: 'product' as const })),
  ...visualProjects.map(project => ({ ...project, category: 'visual' as const })),
  ...aiProjects.map(project => ({ ...project, category: 'personal' as const })),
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
  /** Skip the transition (used to place cards before they animate, or to park cards unseen). */
  instant: boolean;
}
export type CardPositions = Record<string, CardPosition>;

export interface DeckTiming {
  /** Duration of one card move. */
  move: number;
  /** Pause before the new front card (down the list) or the dropping bundle (up the list) starts. */
  lead: number;
  /** Extra pause before the remaining cards follow the new front card. */
  gap: number;
  /** Delay between each remaining card as it settles in behind. */
  stagger: number;
}
export const DECK_TIMING: DeckTiming = { move: 1800, lead: 450, gap: 350, stagger: 140 };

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

const at = (index: number, delay = 0, instant = false, shift: CardPosition['shift'] = 'none'): CardPosition => ({ index, shift, delay, instant });
export const restingPositions = (order: string[]): CardPositions => Object.fromEntries(order.map((path, index) => [path, at(index, 0, true)]));

/**
 * Plan the move between two cyclic orders of the same projects.
 *
 * Down the list (direction 1): the old front card and any skipped cards drop off the bottom together, the chosen
 * card slides to the front, then the rest settle in behind it one after another. The dropped cards are parked at the
 * back of the stack afterwards.
 *
 * Up the list (direction -1): the current cards recede, then the earlier cards drop in from the top as one bundle.
 *
 * A changed project set (a filter change) snaps into place.
 */
export function planDeckMove(previous: string[], next: string[], direction: 1 | -1, timing: DeckTiming = DECK_TIMING): DeckMovePlan {
  const sameSet = previous.length === next.length && next.every(path => previous.includes(path));
  if (!sameSet || next.length === 0) return { start: restingPositions(next), duration: 0 };
  const n = next.length;
  const shiftBy = (previous.indexOf(next[0]) + n) % n;
  if (shiftBy === 0) return { start: Object.fromEntries(next.map((path, index) => [path, at(index)])), duration: 0 };

  if (direction === 1) {
    const start: CardPositions = {};
    const settle: CardPositions = {};
    previous.slice(0, shiftBy).forEach((path, index) => {
      start[path] = at(index, 0, false, 'bottom');
      settle[path] = at(next.indexOf(path), 0, true);
    });
    const followers = Math.min(n - shiftBy - 1, 5);
    next.slice(0, n - shiftBy).forEach((path, index) => {
      start[path] = at(index, index === 0 ? timing.lead : timing.lead + timing.gap + (Math.min(index, 6) - 1) * timing.stagger);
    });
    return { start, settle, duration: timing.lead + timing.gap + Math.max(followers - 1, 0) * timing.stagger + timing.move };
  }

  const entering = n - shiftBy;
  const start: CardPositions = {};
  const nextFrame: CardPositions = {};
  next.forEach((path, index) => {
    if (index < entering) {
      start[path] = at(index, 0, true, 'top');
      nextFrame[path] = at(index, timing.lead);
    } else {
      start[path] = at(index);
    }
  });
  return { start, next: nextFrame, duration: timing.lead + timing.move };
}
